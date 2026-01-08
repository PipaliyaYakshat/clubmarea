import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, ValidateIf } from 'class-validator';

export class UpdateUserDto {
  @ApiProperty({
    example: 'John Updated',
    description: 'User first name',
    required: false,
  })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiProperty({
    example: '9876543210',
    description: 'Phone number',
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => o.phoneNo !== undefined && o.phoneNo !== null && o.phoneNo !== '')
  @IsString()
  @Matches(/^[0-9]{10}$/, { message: 'Phone number must be 10 digits' })
  phoneNo?: string;

  @ApiProperty({
    example: '+1',
    description: 'Country code for the phone number',
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => o.countryCode !== undefined && o.countryCode !== null && o.countryCode !== '')
  @IsString()
  @Matches(/^\+?[1-9]\d{1,14}$/, {
    message:
      'Country code must be in international format (e.g., +1 for the USA)',
  })
  countryCode?: string;

  @ApiProperty({
    type: String,
    format: 'binary',
    required: false,
  })
  @IsOptional()
  profileImage?: string;
}
