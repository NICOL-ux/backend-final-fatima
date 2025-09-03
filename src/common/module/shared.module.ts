import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Historial, HistorialSchema } from '../schema/historial.schema'; // Asegúrate de que la ruta sea correcta
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Historial.name, schema: HistorialSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class SharedModule {}
