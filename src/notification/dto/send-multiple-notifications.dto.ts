import { Type } from 'class-transformer';
import { ArrayMinSize, ValidateNested } from 'class-validator';
import { CreateNotificationDto } from './create-notification.dto';

export class SendMultipleNotificationsDto {
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @Type(() => CreateNotificationDto)
  notifications: CreateNotificationDto[];
}
