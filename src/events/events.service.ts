import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Event, EventDocument } from './entities/event.entity';
import { User, UserDocument } from '../users/entities/user.entity';
import { Model, isValidObjectId } from 'mongoose';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { NotificationService } from '../notification/notification.service';
import { NotificationType } from '../notification/entities/notification.entity';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @InjectModel(Event.name) private readonly eventModel: Model<EventDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly notificationService: NotificationService,
  ) {}

  async create(
    createEventDto: CreateEventDto,
    eventImage: Express.Multer.File,
    userId: string,
  ) {
    try {
      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID');
      }

      if (!eventImage) {
        throw new BadRequestException('Event image is required');
      }

      if (!createEventDto.title) {
        throw new BadRequestException('Title is required');
      }

      if (!createEventDto.description) {
        throw new BadRequestException('Description is required');
      }

      const user = await this.userModel.findById(userId);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      const startDate = new Date(createEventDto.eventStartDate);
      const endDate = new Date(createEventDto.eventEndDate);
      const now = new Date();

      if (startDate < now) {
        throw new BadRequestException('Event start date cannot be in the past');
      }

      if (startDate >= endDate) {
        throw new BadRequestException(
          'Event end date must be after start date',
        );
      }

      const imagePath = `/clubmarea/events/${eventImage.filename}`;

      const event = new this.eventModel({
        title: createEventDto.title,
        eventImage: imagePath,
        description: createEventDto.description,
        duration: createEventDto.duration,
        eventStartDate: startDate,
        eventEndDate: endDate,
        createdBy: userId,
      });

      const savedEvent = await event.save();

      try {
        await this.sendNotificationToAllUsers(
          userId,
          (savedEvent._id as any).toString(),
          savedEvent.title,
          'A new event has been created',
        );
      } catch (notificationError) {
        this.logger.warn(
          `Failed to send notifications for event creation: ${notificationError.message}`,
        );
      }

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Event created successfully',
        data: savedEvent,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findAll(query: { page?: number; limit?: number } = {}) {
    try {
      const page = query.page || 1;
      const limit = query.limit || 10;
      const skip = (page - 1) * limit;

      const filterQuery = { isDeleted: false };

      const total = await this.eventModel.countDocuments(filterQuery).exec();

      const events = await this.eventModel
        .find(filterQuery)
        .populate('createdBy', 'name email')
        .sort({ eventStartDate: 1 })
        .skip(skip)
        .limit(limit)
        .exec();

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Events retrieved successfully.',
        data: events,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid event ID');
    }

    const event = await this.eventModel
      .findOne({ _id: id, isDeleted: false })
      .populate('createdBy', 'name email')
      .exec();

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    return event;
  }

  async update(
    id: string,
    updateEventDto: UpdateEventDto,
    eventImage?: Express.Multer.File,
  ) {
    try {
      if (!isValidObjectId(id)) {
        throw new BadRequestException('Invalid event ID');
      }

      const existingEvent = await this.eventModel
        .findOne({ _id: id, isDeleted: false })
        .exec();

      if (!existingEvent) {
        throw new NotFoundException('Event not found');
      }

      const updateData: any = {};

      if (eventImage) {
        updateData.eventImage = `/clubmarea/events/${eventImage.filename}`;
      }

      if (updateEventDto.title) {
        updateData.title = updateEventDto.title;
      }

      if (updateEventDto.description) {
        updateData.description = updateEventDto.description;
      }

      if (updateEventDto.duration !== undefined) {
        updateData.duration = updateEventDto.duration;
      }

      if (updateEventDto.eventStartDate) {
        updateData.eventStartDate = new Date(updateEventDto.eventStartDate);
      }

      if (updateEventDto.eventEndDate) {
        updateData.eventEndDate = new Date(updateEventDto.eventEndDate);
      }

      const startDate =
        updateData.eventStartDate || existingEvent.eventStartDate;
      const endDate = updateData.eventEndDate || existingEvent.eventEndDate;
      const now = new Date();

      if (updateData.eventStartDate && startDate < now) {
        throw new BadRequestException('Event start date cannot be in the past');
      }

      if (startDate >= endDate) {
        throw new BadRequestException(
          'Event end date must be after start date',
        );
      }

      if (Object.keys(updateData).length === 0) {
        throw new BadRequestException('No fields to update');
      }

      const event = await this.eventModel
        .findOneAndUpdate(
          { _id: id, isDeleted: false },
          { $set: updateData },
          { new: true },
        )
        .populate('createdBy', 'name email')
        .exec();

      if (!event) {
        throw new NotFoundException('Event not found after update');
      }

      try {
        const creatorId = event.createdBy
          ? (event.createdBy as any)._id?.toString() ||
            event.createdBy.toString()
          : existingEvent.createdBy.toString();
        await this.sendNotificationToAllUsers(
          creatorId,
          (event._id as any).toString(),
          event.title,
          'An event has been updated',
        );
      } catch (notificationError) {
        this.logger.warn(
          `Failed to send notifications for event update: ${notificationError.message}`,
        );
      }

      return {
        statusCode: HttpStatus.OK,
        message: 'Event updated successfully',
        data: event,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async remove(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid event ID');
    }

    const event = await this.eventModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: { isDeleted: true } },
        { new: true },
      )
      .exec();

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    return { message: 'Event deleted successfully' };
  }

  private async sendNotificationToAllUsers(
    senderId: string,
    eventId: string,
    eventTitle: string,
    message: string,
  ) {
    try {
      const allUsers = await this.userModel.find().select('_id').lean();

      if (allUsers.length === 0) {
        this.logger.warn('No users found to send notifications');
        return;
      }

      const notifications = allUsers.map((user) => ({
        receiverId: user._id.toString(),
        senderId: senderId,
        title: `Event: ${eventTitle}`,
        body: message,
        type: NotificationType.EVENT_INVITATION,
        contextId: eventId,
      }));

      await this.notificationService.sendMultipleNotifications({
        notifications,
      });

      this.logger.log(
        `Successfully sent ${notifications.length} notifications for event ${eventId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error sending notifications to all users: ${error.message}`,
      );
      throw error;
    }
  }
}
