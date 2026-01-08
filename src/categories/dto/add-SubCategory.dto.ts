import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsString,
  IsOptional,
  IsArray,
  ArrayNotEmpty,
  ValidateNested,
} from 'class-validator';

class AddSubCategoryItem {
  @ApiProperty({ example: 'Yoga' })
  @IsString()
  name: string;
}

export class AddSubCategoryDto {
  @ApiProperty({
    example: '507f1f77bcf86cd799439011',
    description: 'Parent category ID',
  })
  @IsString()
  parentId: string;

  @ApiProperty({
    example: '[{"name":"Yoga"},{"name":"Pilates"}]',
    description:
      'JSON string array of subcategories. Each subcategory should have a "name" field.',
    type: 'string',
  })
  @IsString()
  under: string;

  @ApiProperty({
    type: 'array',
    items: {
      type: 'string',
      format: 'binary',
    },
    description:
      'Image files for each subcategory (one image per subcategory, in the same order)',
    required: false,
  })
  @IsOptional()
  images?: any[];
}
