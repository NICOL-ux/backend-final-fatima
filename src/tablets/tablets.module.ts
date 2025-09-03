import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TabletsService } from './tablets.service';
import { TabletsController } from './tablets.controller';
import { Tablet, TabletSchema } from './schemas/tablet.schema';
import { StudentsModule } from '../students/students.module'; // Importa el StudentsModule
import { SharedModule } from 'src/common/module/shared.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Tablet.name, schema: TabletSchema }]),
    StudentsModule,SharedModule
  ],
  controllers: [TabletsController],
  providers: [TabletsService],
  exports: [TabletsService],
})
export class TabletsModule {}