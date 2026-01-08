import { IsOptional, Matches, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class GetCalendarDto {
  @ApiProperty({
    example: '2024-01',
    description: 'Month in format YYYY-MM (e.g., 2024-01). When provided, returns all data for that month',
    required: false,
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}$/, {
    message: 'Month must be in format YYYY-MM (e.g., 2024-01)',
  })
  month?: string;

  @ApiProperty({
    example: 1,
    description: 'Page number (starts from 1)',
    required: false,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    example: 10,
    description: 'Number of items per page',
    required: false,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
