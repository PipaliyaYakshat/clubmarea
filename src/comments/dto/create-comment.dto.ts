import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCommentDto {
  @ApiPropertyOptional({
    description: 'Identifier of the class being commented on',
    example: '60f7d2c5b4d1a93b2c9c6a32',
  })
  @IsMongoId()
  @IsOptional()
  claseId?: string;

  @ApiPropertyOptional({
    description: 'Identifier of the post being commented on',
    example: '60f7d2c5b4d1a93b2c9c6a33',
  })
  @IsMongoId()
  @IsOptional()
  postId?: string;

  @ApiProperty({
    description: 'Plain text of the comment',
    example: 'Loved this routine!',
  })
  @IsString()
  @IsNotEmpty()
  content: string;
}
