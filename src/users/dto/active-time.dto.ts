import { IsNumber, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class ActiveTimeDto {
  @ApiPropertyOptional({
    example: 120,
    description:
      'Amount of active time to add (number). Typically expressed in seconds.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'activeTime must be a number' })
  activeTime?: number;
}
