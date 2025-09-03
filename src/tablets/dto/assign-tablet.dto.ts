import { IsNumber, IsNotEmpty, Min, Max } from 'class-validator';

export class AssignTabletDto {
  @IsNumber({}, { 
    message: 'El DNI debe ser un número de 8 dígitos' 
  })
  @IsNotEmpty({
    message: 'El DNI es requerido'
  })
  @Min(10000000, {
    message: 'El DNI debe tener exactamente 8 dígitos'
  })
  @Max(99999999, {
    message: 'El DNI debe tener exactamente 8 dígitos'
  })
  dni: number;
}