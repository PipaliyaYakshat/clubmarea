import { IsMongoId, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BuyPlanDto {
  @ApiProperty({
    description: 'Mongo identifier of the subscription plan to be purchased',
    example: '6927eed8e97c72208b4e9691',
  })
  @IsMongoId()
  @IsNotEmpty()
  subscriptionPlanId: string;

  @ApiProperty({
    description: 'Government-issued Card number used for invoicing',
    example: '121234345656',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  cardNumber: string;
}

