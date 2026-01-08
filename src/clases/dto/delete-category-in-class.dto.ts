import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsMongoId } from 'class-validator';

export class DeleteCategoryInClassDto {
  @ApiProperty({
    example: '507f1f77bcf86cd799439011',
    description: 'Category ID to remove from the class',
  })
  @IsString()
  @IsNotEmpty()
  @IsMongoId()
  categoryId: string;
}
