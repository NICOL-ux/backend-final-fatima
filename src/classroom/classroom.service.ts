import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Classroom, ClassroomDocument } from './schemas/classroom.schema';
import { Historial, HistorialDocument } from '../common/schema/historial.schema';
import { CreateClassroomDto } from './dto/create-classroom.dto';
import { UpdateClassroomDto } from './dto/update-classroom.dto';

@Injectable()
export class ClassroomService {
  constructor(
    @InjectModel(Classroom.name)
    private readonly classroomModel: Model<ClassroomDocument>,
    @InjectModel(Historial.name)
    private readonly historialModel: Model<HistorialDocument>,
  ) {}

  async create(
    createClassroomDto: CreateClassroomDto,
  ): Promise<{ classroom: Classroom; message: string; createdAt: Date }> {
    const classroom = await this.classroomModel.create(createClassroomDto);

    const message = `Se creó el aula del grado: ${classroom.grade}, de la sección: ${classroom.section}`;

    await this.historialModel.create({
      entityId: classroom._id,
      entityType: 'Classroom',
      action: 'create',
      message,
    });

    return {
      classroom,
      message,
      createdAt: classroom.createdAt ?? new Date(),
    };
  }

  async findAll(): Promise<Classroom[]> {
    return this.classroomModel.find().populate('students').exec();
  }

  async findOne(id: string): Promise<Classroom> {
    const classroom = await this.classroomModel
      .findById(id)
      .populate('students')
      .exec();

    if (!classroom) {
      throw new NotFoundException(`Classroom with ID ${id} not found`);
    }

    return classroom;
  }

  async update(
    id: string,
    updateClassroomDto: UpdateClassroomDto,
  ): Promise<Classroom> {
    const updatedClassroom = await this.classroomModel
      .findByIdAndUpdate(id, updateClassroomDto, { new: true })
      .exec();

    if (!updatedClassroom) {
      throw new NotFoundException(`Classroom with ID ${id} not found`);
    }

    await this.historialModel.create({
      entityId: updatedClassroom._id,
      entityType: 'Classroom',
      action: 'update',
      message: `Aula actualizada: Grado ${updatedClassroom.grade}, Sección ${updatedClassroom.section}`,
    });

    return updatedClassroom;
  }

  async remove(id: string): Promise<void> {
    const deletedClassroom = await this.classroomModel.findByIdAndDelete(id).exec();

    if (!deletedClassroom) {
      throw new NotFoundException(`Classroom with ID ${id} not found`);
    }

    await this.historialModel.create({
      entityId: deletedClassroom._id,
      entityType: 'Classroom',
      action: 'delete',
      message: `Se eliminó el aula ${deletedClassroom.grade}-${deletedClassroom.section}`,
    });
  }
}
