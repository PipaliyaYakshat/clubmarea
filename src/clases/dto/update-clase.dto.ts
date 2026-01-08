import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumberString } from 'class-validator';

export class UpdateClaseDto {
  @ApiProperty({
    example: 'Yoga Basics Updated',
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
    description: 'Video file to upload.',
  })
  @IsOptional()
  video?: any;

  @ApiProperty({
    example: '45',
    description:
      'Duration of the class in minutes (string when sent via multipart/form-data)',
    required: false,
  })
  @IsNumberString()
  @IsOptional()
  duration?: string;
}
