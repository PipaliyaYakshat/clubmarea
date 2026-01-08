import {
  Controller,
  Get,
  Post,
  Body,
  Delete,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationService } from './notification.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { SendMultipleNotificationsDto } from './dto/send-multiple-notifications.dto';
import { JwtAuthGuard } from 'src/auth/lib/jwt-auth.guard';
import { RolesGuard } from 'src/auth/lib/roles.guard';

@ApiTags('Notification Controller')
@Controller('notification')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post('send-single')
  sendSingleNotification(@Body() createNotificationDto: CreateNotificationDto) {
    return this.notificationService.sendSingleNotification(
      createNotificationDto,
    );
  }

  @Post('send-multiple')
  sendMultipleNotifications(
    @Body() sendMultipleNotificationsDto: SendMultipleNotificationsDto,
  ) {
    return this.notificationService.sendMultipleNotifications(
      sendMultipleNotificationsDto,
    );
  }

  @Get('me')
  getMyNotifications(@Req() req) {
    return this.notificationService.getNotificationsByUser(req.user.id);
  }

  @Delete('me/clear')
  clearMyNotifications(@Req() req) {
    return this.notificationService.clearAllNotifications(req.user.id);
  }
}
