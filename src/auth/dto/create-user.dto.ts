import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  Matches,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'John', description: 'User first name' })
  @IsString({ message: 'First name must be a string' })
  @IsNotEmpty({ message: 'First name is required' })
  firstName: string;

  @ApiProperty({ example: 'john@example.com', description: 'User email' })
  @IsEmail({}, { message: 'Please provide a valid email' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @ApiProperty({
    example: 'Pass@123',
    description: 'Password (min 6 characters)',
  })
  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password: string;

  @ApiProperty({
    example: '9876543210',
    description: '10-digit phone number',
  })
  @IsString({ message: 'Phone number must be a string' })
  @Matches(/^\d{10}$/, { message: 'Phone number must be exactly 10 digits' })
  phoneNo: string;

  @ApiProperty({
    example: '+91',
    description: 'Country calling code (e.g. +91, +1)',
  })
  @IsOptional()
  @IsString({ message: 'Country code must be a string' })
  @Matches(/^\+[1-9]\d{0,3}$/, { message: 'Invalid country code format' })
  countryCode: string;

  // @ApiProperty({
  //   example:
  //     'cWMdtfRqJwJjL8LzaRklGS:APA91bGQCXk_V-aqSQF1B8SJNA-Ui6iRtoOBkf6UkoFH_kvR61WKNkvoOCJrXSblbDynyeRZ5VGfKS9pPp4QC_pDDSvPj4fAd1P0lGN3_aPGnLpAvUtM-7U',
  //   description: 'Firebase Cloud Messaging token',
  //   required: false,
  // })
  // @IsOptional()
  // @IsString({ message: 'FCM token must be a string' })
  // fcmToken?: string;
}
