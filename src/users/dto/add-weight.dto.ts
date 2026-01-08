import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class AddWeightDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsDateString({}, { message: 'todayDate must be a valid ISO date string' })
  todayDate: Date;

  @ApiProperty({
    example: 145.6,
    description: 'User weight in pounds.',
  })
  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber({}, { message: 'weightLbs must be a valid number' })
  weightLbs: number;
}
