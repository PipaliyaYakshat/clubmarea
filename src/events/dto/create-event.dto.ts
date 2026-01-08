import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEventDto {
  @ApiProperty({
    example: 'Summer Festival 2024',
    description: 'Title of the event',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Event image file',
  })
  @IsOptional()
  eventImage?: any;

  @ApiProperty({
    example: 'This is a description of the event',
    description: 'Description of the event',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    example: 120,
    description: 'Duration of the event in minutes',
  })
  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  duration: number;

  @ApiProperty({
    example: '2025-12-12T10:00:00Z',
    description: 'Event start date and time',
  })
  @IsDateString()
  @IsNotEmpty()
  eventStartDate: string;

  @ApiProperty({
    example: '2025-12-12T12:00:00Z',
    description: 'Event end date and time',
  })
  @IsDateString()
  @IsNotEmpty()
  eventEndDate: string;
}
