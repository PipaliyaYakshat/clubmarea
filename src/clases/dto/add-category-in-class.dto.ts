import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsString,
  IsNotEmpty,
  IsMongoId,
  ArrayNotEmpty,
} from 'class-validator';

export class AddCategoryInClassDto {
  @ApiProperty({
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
    description: 'Array of Category IDs to add to the class',
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsMongoId({ each: true })
  categoryIds: string[];
}
