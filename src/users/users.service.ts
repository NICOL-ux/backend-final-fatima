import {
  ConflictException,
  HttpStatus,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { Historial, HistorialDocument } from 'src/common/schema/historial.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { hashPassword } from 'src/common/encrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Historial.name)
    private readonly historialModel: Model<HistorialDocument>,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const { email, password, firstName, lastName, role } = createUserDto;

    const emailExists = await this.userModel.findOne({ email }).exec();
    if (emailExists) {
      throw new ConflictException(`El email ${email} ya está registrado`);
    }

    const passwordHash = await hashPassword(password);

    const newUser = await this.userModel.create({
      firstName,
      lastName,
      email,
      password: passwordHash,
      role: role || 'user',
    });

    await this.historialModel.create({
      entityId: newUser._id,
      entityType: 'User',
      action: 'create',
      message: `Nuevo usuario registrado: ${firstName} ${lastName} (${email}) como ${role || 'user'}`,
    });

    return {
      message: 'Usuario creado correctamente',
      status: HttpStatus.CREATED,
    };
  }

  async findAll(): Promise<User[]> {
    return this.userModel.find().exec();
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userModel.findById(id).exec();
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async findByEmail(email: string) {
    const user = await this.userModel.findOne({ email }).exec();
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const existingUser = await this.userModel.findById(id).exec();
    if (!existingUser) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
      const emailExists = await this.userModel.findOne({
        email: updateUserDto.email,
        _id: { $ne: id },
      }).exec();
      if (emailExists) {
        throw new ConflictException(`El email ${updateUserDto.email} ya está registrado`);
      }
    }

    if (updateUserDto.password) {
      updateUserDto.password = await hashPassword(updateUserDto.password);
    }

    const updatedUser = await this.userModel.findByIdAndUpdate(
      id,
      updateUserDto,
      { new: true },
    ).exec();

    if (!updatedUser) {
      throw new NotFoundException('Usuario no encontrado');
    }

    await this.historialModel.create({
      entityId: updatedUser._id,
      entityType: 'User',
      action: 'update',
      message: `Usuario actualizado: ${updatedUser.email}`,
    });

    return updatedUser;
  }

  async remove(id: string): Promise<{ message: string }> {
    const user = await this.userModel.findById(id).exec();
    if (!user) throw new NotFoundException('Usuario no encontrado');

    await this.userModel.findByIdAndDelete(id).exec();

    await this.historialModel.create({
      entityId: id,
      entityType: 'User',
      action: 'delete',
      message: `Usuario eliminado: ${user.email}`,
    });

    return { message: 'Usuario eliminado correctamente' };
  }

  async getHistory() {
    try {
      const history = await this.historialModel.find().sort({ createdAt: -1 }).exec();
      return {
        data: history,
        count: history.length,
        status: HttpStatus.OK,
      };
    } catch (error) {
      throw new InternalServerErrorException('Error al obtener el historial');
    }
  }
}
