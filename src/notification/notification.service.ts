import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, isValidObjectId } from 'mongoose';
import * as admin from 'firebase-admin';

import { CreateNotificationDto } from './dto/create-notification.dto';
import { SendMultipleNotificationsDto } from './dto/send-multiple-notifications.dto';
import {
  Notification,
  NotificationDocument,
  NotificationType,
} from './entities/notification.entity';
import { User, UserDocument } from '../users/entities/user.entity';
import { serviceAccount } from './entities/firebaseService';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(
          serviceAccount as admin.ServiceAccount,
        ),
      });
    }
  }

  async sendSingleNotification(createNotificationDto: CreateNotificationDto) {
    try {
      const { receiverId, senderId, title, body, type, contextId } =
        createNotificationDto;

      this.ensureValidObjectId(receiverId, 'receiverId');
      this.ensureValidObjectId(senderId, 'senderId');

      const [receiver, senderExists] = await Promise.all([
        this.userModel.findById(receiverId),
        this.userModel.exists({ _id: senderId }),
      ]);

      if (!receiver) {
        throw new NotFoundException('Receiver not found');
      }

      if (!senderExists) {
        throw new NotFoundException('Sender not found');
      }

      const notification = await this.notificationModel.create({
        receiverId,
        senderId,
        title,
        body,
        type,
        contextId,
      });

      if (receiver.fcmToken) {
        await this.pushNotification(receiver.fcmToken, {
          title,
          body,
          data: {
            receiverId,
            senderId,
            type: type ?? '',
            notificationId: notification._id.toString(),
            contextId: notification.contextId ?? contextId ?? '',
          },
        });
      }

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Notification sent successfully',
        data: notification,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async sendMultipleNotifications(
    sendMultipleNotificationsDto: SendMultipleNotificationsDto,
  ) {
    try {
      const { notifications } = sendMultipleNotificationsDto;

      const receiverIds = Array.from(
        new Set(notifications.map((notification) => notification.receiverId)),
      );
      const senderIds = Array.from(
        new Set(notifications.map((notification) => notification.senderId)),
      );

      receiverIds.forEach((id) => this.ensureValidObjectId(id, 'receiverId'));
      senderIds.forEach((id) => this.ensureValidObjectId(id, 'senderId'));

      const [receivers, senders] = await Promise.all([
        this.userModel
          .find({ _id: { $in: receiverIds } })
          .select(['_id', 'fcmToken'])
          .lean(),
        this.userModel
          .find({ _id: { $in: senderIds } })
          .select('_id')
          .lean(),
      ]);

      if (receivers.length !== receiverIds.length) {
        throw new NotFoundException('One or more receivers not found');
      }

      if (senders.length !== senderIds.length) {
        throw new NotFoundException('One or more senders not found');
      }

      const receiverMap = new Map(
        receivers.map((receiver) => [receiver._id.toString(), receiver]),
      );

      const createdNotifications =
        await this.notificationModel.insertMany(notifications);

      await Promise.all(
        createdNotifications.map(async (notification) => {
          const receiver = receiverMap.get(notification.receiverId.toString());
          if (receiver?.fcmToken) {
            await this.pushNotification(receiver.fcmToken, {
              title: notification.title,
              body: notification.body,
              data: {
                receiverId: notification.receiverId.toString(),
                senderId: notification.senderId.toString(),
                type: notification.type ?? '',
                notificationId: notification._id.toString(),
                contextId: notification.contextId ?? '',
              },
            });
          }
        }),
      );

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Notifications sent successfully',
        data: createdNotifications,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getNotificationsByUser(userId: string) {
    try {
      this.ensureValidObjectId(userId, 'userId');

      await this.notificationModel.updateMany(
        { receiverId: userId, isRead: false },
        { $set: { isRead: true } },
      );

      const notifications = await this.notificationModel
        .find({ receiverId: userId })
        .sort({ createdAt: -1 })
        .lean();

      return {
        statusCode: HttpStatus.OK,
        message: 'Notifications retrieved successfully',
        data: notifications,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async clearAllNotifications(userId: string) {
    try {
      this.ensureValidObjectId(userId, 'userId');

      const result = await this.notificationModel.deleteMany({
        receiverId: userId,
      });

      return {
        statusCode: HttpStatus.OK,
        message: 'Notifications cleared successfully',
        data: { deletedCount: result.deletedCount ?? 0 },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async sendPushOnlyNotification(createNotificationDto: CreateNotificationDto) {
    try {
      const { receiverId, senderId, title, body, type, contextId } =
        createNotificationDto;

      this.ensureValidObjectId(receiverId, 'receiverId');
      this.ensureValidObjectId(senderId, 'senderId');

      const [receiver, senderExists] = await Promise.all([
        this.userModel.findById(receiverId),
        this.userModel.exists({ _id: senderId }),
      ]);

      if (!receiver) {
        throw new NotFoundException('Receiver not found');
      }

      if (!senderExists) {
        throw new NotFoundException('Sender not found');
      }

      if (receiver.fcmToken) {
        await this.pushNotification(receiver.fcmToken, {
          title,
          body,
          data: {
            receiverId,
            senderId,
            type: type ?? '',
            contextId: contextId ?? '',
          },
        });
      }

      return {
        statusCode: HttpStatus.OK,
        message: 'Push notification sent successfully',
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async removeNotificationByContext(params: {
    receiverId: string;
    senderId: string;
    contextId: string;
    type?: NotificationType;
  }) {
    try {
      const { receiverId, senderId, contextId, type } = params;

      if (!contextId) {
        throw new BadRequestException('Invalid contextId');
      }

      this.ensureValidObjectId(receiverId, 'receiverId');
      this.ensureValidObjectId(senderId, 'senderId');

      const filter: FilterQuery<NotificationDocument> = {
        receiverId,
        senderId,
        contextId,
      };

      if (type) {
        filter.type = type;
      }

      await this.notificationModel.deleteMany(filter);

      return {
        statusCode: HttpStatus.OK,
        message: 'Notification removed successfully',
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private ensureValidObjectId(id: string, fieldName: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }
  }

  private async pushNotification(
    token: string,
    payload: {
      title: string;
      body: string;
      data: Record<string, string>;
    },
  ) {
    try {
      await admin.messaging().send({
        token,
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data: payload.data,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to send push notification: ${error.message || error}`,
      );
    }
  }
}
