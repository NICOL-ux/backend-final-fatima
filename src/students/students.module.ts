import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StudentsService } from './students.service';
import { StudentsController } from './students.controller';
import { Student, StudentSchema } from './schemas/student.schema';
import { SharedModule } from 'src/common/module/shared.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Student.name, schema: StudentSchema }]),SharedModule
  ],
  controllers: [StudentsController],
  providers: [StudentsService],
  exports: [
    StudentsService,
    MongooseModule.forFeature([{ name: Student.name, schema: StudentSchema }]) // Exporta el modelo
  ],
})
export class StudentsModule {}