import {
  IsString,
  IsInt,
  Min,
  Max,
  IsMongoId,
  IsOptional,
  Length,
  Matches,
  IsNotEmpty
} from 'class-validator';

export class CreateStudentDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es requerido' })
  firstName: string;

  @IsString()
  @IsNotEmpty({ message: 'El apellido es requerido' })
  lastName: string;

  @IsString()
  @IsNotEmpty({ message: 'El DNI es requerido' })
  @Length(8, 8, { message: 'El DNI debe tener exactamente 8 dígitos' })
  @Matches(/^[0-9]+$/, { message: 'El DNI solo debe contener números' })
  dni: string;

  @IsInt()
  @Min(1, { message: 'El grado mínimo es 1' })
  @Max(5, { message: 'El grado máximo es 5' })
  grade: number;

  @IsString()
  @IsNotEmpty({ message: 'La sección es requerida' })
  section: string;

  @IsOptional()
  @IsMongoId({ message: 'ID de tablet no válido' })
  tablet?: string;

  @IsOptional()
  @IsMongoId({ message: 'ID de aula no válido' })
  classroom?: string;
}