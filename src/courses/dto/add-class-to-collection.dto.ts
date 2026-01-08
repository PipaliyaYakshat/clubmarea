import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsArray } from 'class-validator';

export class AddClassToCollectionDto {
  @ApiProperty({
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
    description: 'Array of class IDs to add to the collection',
  })
  @IsArray()
  @IsNotEmpty()
  clases: string[];
}
