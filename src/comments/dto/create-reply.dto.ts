import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateReplyDto {
  @ApiProperty({
    description: 'Plain text of the reply',
    example: 'Same here, day 3 and still sweating!',
  })
  @IsString()
  @IsNotEmpty()
  content: string;
}
