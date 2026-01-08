import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class UpdatePostDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Post image file',
    required: false,
  })
  @IsOptional()
  postImage?: any;

  @ApiProperty({
    example: 'This is a description of the post',
    description: 'Description of the post',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;
}
