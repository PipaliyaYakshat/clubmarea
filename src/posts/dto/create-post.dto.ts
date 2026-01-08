import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreatePostDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Post image file',
  })
  @IsOptional()
  postImage?: any;

  @ApiProperty({
    example: 'This is a description of the post',
    description: 'Description of the post',
  })
  @IsString()
  @IsNotEmpty()
  description: string;
}
