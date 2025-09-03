import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Student extends Document {
  @Prop({ required: true })
  firstName: string;

  @Prop({ required: true })
  lastName: string;

  @Prop({ required: true, unique: true })
  dni: string;

  @Prop({ required: true })
  grade: number;

  @Prop({ required: true })
  section: string;

  @Prop()
  tablet?: string;

  @Prop()
  classroom?: string;
}

export const StudentSchema = SchemaFactory.createForClass(Student);
export type StudentDocument = Student & Document;