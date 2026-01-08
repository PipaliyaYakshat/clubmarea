import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsArray } from 'class-validator';

export class UploadProgressImagesDto {
  @ApiProperty({
    type: 'array',
    items: {
      type: 'string',
      format: 'binary',
    },
    required: false,
    description: 'Upload one or more progress images',
  })
  @IsOptional()
  @IsArray()
  progressImage?: any[];
}
