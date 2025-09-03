import { 
  Injectable, 
  NotFoundException, 
  BadRequestException,
  ConflictException 
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Tablet, TabletDocument } from './schemas/tablet.schema';
import { Historial, HistorialDocument } from '../common/schema/historial.schema';
import { StudentDocument } from '../students/schemas/student.schema';
import { CreateTabletDto } from './dto/create-tablet.dto';
import { UpdateTabletDto } from './dto/update-tablet.dto';

@Injectable()
export class TabletsService {
  constructor(
    @InjectModel(Tablet.name)
    private readonly tabletModel: Model<TabletDocument>,
    @InjectModel('Student')
    private readonly studentModel: Model<StudentDocument>,
    @InjectModel(Historial.name)
    private readonly historialModel: Model<HistorialDocument>
  ) {}

  async create(dto: CreateTabletDto): Promise<Tablet> {
    const tablet = await this.tabletModel.create(dto);

    await this.historialModel.create({
      entityId: tablet._id,
      entityType: 'Tablet',
      action: 'create',
      message: `Nueva tablet ${tablet.code} registrada`,
    });

    return tablet;
  }

  async findAll(): Promise<Tablet[]> {
    return this.tabletModel.find()
      .populate({
        path: 'assignedTo',
        select: 'dni firstName lastName'
      })
      .exec();
  }

  async update(id: string, dto: UpdateTabletDto): Promise<Tablet> {
    // 1) Verifico que exista
    const existingTablet = await this.tabletModel.findById(id).exec();
    if (!existingTablet) {
      throw new NotFoundException('Tablet no encontrada');
    }

    // 2) Si cambian código, me aseguro de que no exista duplicado
    if (dto.code && dto.code !== existingTablet.code) {
      const codeExists = await this.tabletModel.findOne({ code: dto.code }).exec();
      if (codeExists) {
        throw new ConflictException(`El código ${dto.code} ya está en uso`);
      }
    }

    // 3) Actualizo y obtengo la versión nueva
    const updatedTablet = await this.tabletModel
      .findByIdAndUpdate(id, dto, { new: true })
      .exec();

    // 4) Lanzo excepción si por alguna razón es null
    if (!updatedTablet) {
      throw new NotFoundException('Tablet no encontrada después de la actualización');
    }

    // 5) Registro en historial
    await this.historialModel.create({
      entityId: updatedTablet._id,
      entityType: 'Tablet',
      action: 'update',
      message: `Tablet ${updatedTablet.code} actualizada`,
    });

    return updatedTablet;
  }

  async assign(id: string, dni: number): Promise<Tablet> {
    if (dni < 10000000 || dni > 99999999) {
      throw new BadRequestException('El DNI debe tener exactamente 8 dígitos');
    }

    const dniString = dni.toString();
    const tablet = await this.tabletModel.findById(id).exec();
    if (!tablet) throw new NotFoundException('Tablet no encontrada');

    const student = await this.studentModel.findOne({ dni: dniString }).exec();
    if (!student) throw new NotFoundException(`Estudiante con DNI ${dni} no encontrado`);

    const existingAssignment = await this.tabletModel.findOne({
      assignedTo: student._id,
      _id: { $ne: id }
    }).exec();

    if (existingAssignment) {
      throw new ConflictException(`El estudiante ya tiene asignada la tablet ${existingAssignment.code}`);
    }

    tablet.assignedTo = student._id as Types.ObjectId;
    tablet.status = 'in_use';
    const savedTablet = await tablet.save();

    await this.historialModel.create({
      entityId: savedTablet._id,
      entityType: 'Tablet',
      action: 'assign',
      message: `Tablet ${savedTablet.code} asignada al estudiante ${student.firstName} ${student.lastName} (DNI ${student.dni})`,
    });

    return savedTablet;
  }

  async unassign(id: string): Promise<Tablet> {
    const tablet = await this.tabletModel.findById(id).populate('assignedTo').exec();
    if (!tablet) throw new NotFoundException('Tablet no encontrada');

    const prevStudent = tablet.assignedTo as any;
    tablet.assignedTo = null;
    tablet.status = 'free';
    const savedTablet = await tablet.save();

    await this.historialModel.create({
      entityId: savedTablet._id,
      entityType: 'Tablet',
      action: 'unassign',
      message: `Tablet ${savedTablet.code} desasignada del estudiante ${prevStudent?.firstName || ''} ${prevStudent?.lastName || ''} (DNI ${prevStudent?.dni || 'N/A'})`,
    });

    return savedTablet;
  }

  async delete(id: string): Promise<{ message: string }> {
    const tablet = await this.tabletModel.findById(id).exec();
    if (!tablet) throw new NotFoundException('Tablet no encontrada');

    await this.historialModel.create({
      entityId: tablet._id,
      entityType: 'Tablet',
      action: 'delete',
      message: `Tablet ${tablet.code} eliminada`,
    });

    await tablet.deleteOne();

    return { message: 'Tablet eliminada correctamente' };
  }

  async stats() {
    const [inUse, free, inactive] = await Promise.all([
      this.tabletModel.countDocuments({ status: 'in_use' }).exec(),
      this.tabletModel.countDocuments({ status: 'free' }).exec(),
      this.tabletModel.countDocuments({ status: 'inactive' }).exec(),
    ]);

    return { inUse, free, inactive };
  }

  async findByStudentDni(dni: number): Promise<Tablet | null> {
    const dniString = dni.toString();
    const student = await this.studentModel.findOne({ dni: dniString }).exec();
    if (!student) return null;

    return this.tabletModel.findOne({ assignedTo: student._id })
      .populate({
        path: 'assignedTo',
        select: 'dni firstName lastName'
      })
      .exec();
  }
}
