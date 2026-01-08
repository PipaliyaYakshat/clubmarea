import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  IsOptional,
} from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'john@example.com', description: 'User email' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'Pass@123', description: 'User password' })
  @IsString()
  @MinLength(6)
  @IsNotEmpty()
  password: string;

  // @ApiProperty({
  //   example:
  //     'cWMdtfRqJwJjL8LzaRklGS:APA91bGQCXk_V-aqSQF1B8SJNA-Ui6iRtoOBkf6UkoFH_kvR61WKNkvoOCJrXSblbDynyeRZ5VGfKS9pPp4QC_pDDSvPj4fAd1P0lGN3_aPGnLpAvUtM-7U',
  //   description: 'Firebase Cloud Messaging token',
  //   required: false,
  // })
  // @IsOptional()
  // @IsString()
  // fcmToken?: string;
}
