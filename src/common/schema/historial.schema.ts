import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Historial {
  @Prop({ type: Types.ObjectId, required: true })
  entityId: Types.ObjectId;

  @Prop({ required: true })
  entityType: string; // 'Classroom', 'Tablet', etc.

  @Prop({ required: true })
  action: string; // 'create', 'update', 'delete'

  @Prop({ required: true })
  message: string;
}

export type HistorialDocument = Historial & Document;
export const HistorialSchema = SchemaFactory.createForClass(Historial);