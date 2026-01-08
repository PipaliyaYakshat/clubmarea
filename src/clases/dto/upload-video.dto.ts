import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumberString } from 'class-validator';

export class UploadVideoDto {
  @ApiProperty({
    example: 'Yoga Basics',
    description: 'Name of the class',
    required: false,
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    required: false,
    description: 'Upload video file',
  })
  @IsOptional()
  video?: any;

  @ApiProperty({
    example: '30',
    description: 'Duration of the class in minutes',
    required: false,
  })
  @IsNumberString()
  @IsOptional()
  duration?: string;
}
