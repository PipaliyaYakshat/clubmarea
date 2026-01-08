import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsNotEmpty } from 'class-validator';

export class CreateClaseDto {
  @ApiProperty({
    example: 'Yoga Basics',
    description: 'Name of the class',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 'https://example.com/video.mp4',
    description: 'Video URL or path',
  })
  @IsString()
  @IsNotEmpty()
  video: string;

  @ApiProperty({
    example: 30,
    description: 'Duration of the class in minutes',
  })
  @IsNumber()
  @IsNotEmpty()
  duration: number;
}
