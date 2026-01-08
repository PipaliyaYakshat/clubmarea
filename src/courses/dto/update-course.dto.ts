import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsArray } from 'class-validator';

export class UpdateCourseDto {
  @ApiProperty({
    example: 'Yoga Masterclass Collection Updated',
    description: 'Title of the course collection',
    required: false,
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
    description: 'Array of class IDs in the collection',
    required: false,
  })
  @IsArray()
  @IsOptional()
  clases?: string[];
}
