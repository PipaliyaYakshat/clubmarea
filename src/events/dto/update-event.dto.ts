import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateEventDto {
  @ApiProperty({
    example: 'Summer Festival 2024',
    description: 'Title of the event',
    required: false,
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Event image file',
    required: false,
  })
  @IsOptional()
  eventImage?: any;

  @ApiProperty({
    example: 'This is a description of the event',
    description: 'Description of the event',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    example: 120,
    description: 'Duration of the event in minutes',
    required: false,
  })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  duration?: number;

  @ApiProperty({
    example: '2024-06-15T10:00:00Z',
    description: 'Event start date and time',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  eventStartDate?: string;

  @ApiProperty({
    example: '2024-06-15T12:00:00Z',
    description: 'Event end date and time',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  eventEndDate?: string;
}
