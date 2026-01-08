import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, Min, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export enum SelectType {
  CLASS = 'class',
  COURSE = 'course',
}

export class FilterByNameDto {
  @ApiProperty({
    example: 1,
    description: 'Page number (starts from 1)',
    required: false,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    example: 10,
    description: 'Number of items per page',
    required: false,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiProperty({
    example: 'class',
    description: 'Select type to filter: "class" or "course". If "class" is selected, only class data will be returned. If "course" is selected, only course data will be returned.',
    required: false,
    enum: SelectType,
  })
  @IsOptional()
  @IsEnum(SelectType)
  select?: SelectType;

  @ApiProperty({
    example: 'Yoga Class',
    description: 'Filter by class name (case-insensitive partial match)',
    required: false,
  })
  @IsOptional()
  @IsString()
  className?: string;

  @ApiProperty({
    example: 'Beginner Course',
    description: 'Filter by course name/title (case-insensitive partial match)',
    required: false,
  })
  @IsOptional()
  @IsString()
  courseName?: string;

  @ApiProperty({
    example: '5-10 min',
    description:
      'Filter by duration range. Options: "5-10 min", "10-20 min", "20-30 min", "30-45 min", "45+ min"',
    required: false,
  })
  @IsOptional()
  @IsString()
  duration?: string;

  @ApiProperty({
    example: 'Low',
    description: 'Filter by intensity. Options: "Low", "Media", "High"',
    required: false,
  })
  @IsOptional()
  @IsString()
  intensity?: string;

  @ApiProperty({
    example: 'Abs',
    description:
      'Filter by objective by area. Options: "Abs", "Arms", "Legs", "Pump", "Full Body", "Molding", "Body Lymphatic Drainage", "Full face", "Neck", "Double chin and facial oval", "Nasolabial fold and corners of the mouth", "Cheekbones and cheeks", "Nose", "Eyes", "Eyebrow and forehead"',
    required: false,
  })
  @IsOptional()
  @IsString()
  objectiveByArea?: string;

  @ApiProperty({
    example: 'Barre',
    description:
      'Filter by category. Options: "Barre", "Yoga", "Pilates", "Sculpt", "Prenatal / Postnatal", "Meditation and breathing", "Nutrition", "Hormonal synchronization", "Biohacking", "Personal growth", "Yoga Facial", "Stretching"',
    required: false,
  })
  @IsOptional()
  @IsString()
  categories?: string;

  @ApiProperty({
    example: 'Without equipment',
    description:
      'Filter by equipment. Options: "Without equipment", "Weights", "gaiters", "League", "Guasha", "Drainage shovel", "Dry Brush", "Block"',
    required: false,
  })
  @IsOptional()
  @IsString()
  equipment?: string;

  @ApiProperty({
    example: 'Camila',
    description: 'Filter by coach name',
    required: false,
  })
  @IsOptional()
  @IsString()
  coaches?: string;
}
