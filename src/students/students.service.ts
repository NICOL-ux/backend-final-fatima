import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Student, StudentDocument } from './schemas/student.schema';
import {
  Historial,
  HistorialDocument,
} from '../common/schema/historial.schema';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';

@Injectable()
export class StudentsService {
  constructor(
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
    @InjectModel(Historial.name)
    private readonly historialModel: Model<HistorialDocument>,
  ) {}

  async create(createStudentDto: CreateStudentDto): Promise<Student> {
    const existingStudent = await this.studentModel
      .findOne({ dni: createStudentDto.dni })
      .exec();

    if (existingStudent) {
      throw new ConflictException('El DNI ya está registrado');
    }

    const student = await new this.studentModel(createStudentDto).save();

    await this.historialModel.create({
      entityId: student._id,
      entityType: 'Student',
      action: 'create',
      message: `Nuevo estudiante registrado: ${student.firstName} ${student.lastName} (DNI: ${student.dni}) | Grado: ${student.grade}° Sección: ${student.section} | ${student.tablet ? 'Tablet asignada: ' + student.tablet : 'Sin tablet asignada'}`,
    });

    return student;
  }

  async findAll(): Promise<Student[]> {
    return this.studentModel
      .find()
      .populate('tablet')
      .populate('classroom')
      .exec();
  }

  async findOne(id: string): Promise<Student> {
    const student = await this.studentModel
      .findById(id)
      .populate('tablet')
      .populate('classroom')
      .exec();

    if (!student) throw new NotFoundException('Estudiante no encontrado');
    return student;
  }

  async findByDni(dni: string): Promise<Student | null> {
    return this.studentModel.findOne({ dni }).exec();
  }

  async update(
    id: string,
    updateStudentDto: UpdateStudentDto,
  ): Promise<Student> {
    if (updateStudentDto.dni) {
      const existingStudent = await this.studentModel
        .findOne({
          dni: updateStudentDto.dni,
          _id: { $ne: id },
        })
        .exec();

      if (existingStudent) {
        throw new ConflictException('El DNI ya está registrado');
      }
    }

    const oldStudent = await this.studentModel.findById(id).lean().exec();

    const updatedStudent = await this.studentModel
      .findByIdAndUpdate(id, updateStudentDto, {
        new: true,
      })
      .exec();

    if (!updatedStudent) {
      throw new NotFoundException('Estudiante no encontrado');
    }

    await this.historialModel.create({
      entityId: updatedStudent._id,
      entityType: 'Student',
      action: 'update',
      message: `Datos actualizados de ${oldStudent?.firstName} ${oldStudent?.lastName} (DNI: ${oldStudent?.dni})`,
    });

    return updatedStudent;
  }

  async remove(id: string): Promise<{ message: string }> {
    const deletedStudent = await this.studentModel.findByIdAndDelete(id).lean().exec();

    if (!deletedStudent) {
      throw new NotFoundException('Estudiante no encontrado');
    }

    await this.historialModel.create({
      entityId: deletedStudent._id,
      entityType: 'Student',
      action: 'delete',
      message: `Estudiante eliminado: ${deletedStudent.firstName} ${deletedStudent.lastName} (DNI: ${deletedStudent.dni})`,
    });

    return { message: 'Estudiante eliminado correctamente' };
  }
}
