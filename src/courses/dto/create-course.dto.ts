import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsArray, IsOptional } from 'class-validator';

export class CreateCourseDto {
  @ApiProperty({
    example: 'Yoga Masterclass Collection',
    description: 'Title of the course collection',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: ['692179adba062374d18a2de2', '69217a3223e3fdf0aded70a2'],
    description: 'Array of class IDs to add to the collection',
    required: false,
  })
  @IsArray()
  @IsOptional()
  clases?: string[];
}
