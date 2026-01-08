import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({
    example: 'Duration',
    description:
      'Name of the category. For main categories, omit parentId. For subcategories, provide parentId.',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: '507f1f77bcf86cd799439011',
    required: false,
    description:
      'Optional: ID of parent category. If provided, creates a subcategory. If omitted, creates a main category.',
  })
  @IsString()
  @IsOptional()
  parentId?: string;
}
