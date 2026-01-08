import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Calendar, CalendarDocument } from './entities/calendar.entity';
import { AddToCalendarDto } from './dto/add-to-calendar.dto';
import { GetCalendarDto } from './dto/get-calendar.dto';
import { Course, CourseDocument } from '../courses/entities/course.entity';

@Injectable()
export class CalendarService {
  constructor(
    @InjectModel(Calendar.name) private calendarModel: Model<CalendarDocument>,
    @InjectModel(Course.name) private courseModel: Model<CourseDocument>,
  ) {}

  async addToCalendar(userId: string, addToCalendarDto: AddToCalendarDto) {
    try {
      const { date, clasesId } = addToCalendarDto;

      const existingEntry = await this.calendarModel.findOne({
        userId: new Types.ObjectId(userId),
        clasesId: new Types.ObjectId(clasesId),
        date: new Date(date),
        isDeleted: false,
      });

      if (existingEntry) {
        throw new BadRequestException(
          'This class is already added to calendar for this date',
        );
      }

      const existingDateEntry = await this.calendarModel.findOne({
        userId: new Types.ObjectId(userId),
        date: new Date(date),
        isDeleted: false,
      });

      if (existingDateEntry) {
        throw new BadRequestException(
          'Only one class can be scheduled per date',
        );
      }

      const calendarEntry = new this.calendarModel({
        userId: new Types.ObjectId(userId),
        clasesId: new Types.ObjectId(clasesId),
        date: new Date(date),
      });

      await calendarEntry.save();

      return {
        success: true,
        message: 'Class added to calendar successfully',
        data: calendarEntry,
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async getCalendarCourseAndClass(
    userId: string,
    getCalendarDto: GetCalendarDto,
  ) {
    try {
      const query: any = {
        userId: new Types.ObjectId(userId),
        isDeleted: false,
      };

      // Handle month filtering - if month is provided, calculate start and end dates
      if (getCalendarDto.month) {
        const [year, month] = getCalendarDto.month.split('-').map(Number);
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59, 999);
        query.date = {
          $gte: startDate,
          $lte: endDate,
        };
      }

      // Pagination setup
      const page = getCalendarDto.page || 1;
      const limit = getCalendarDto.limit || 10;
      const skip = (page - 1) * limit;

      // Get total count for pagination
      const total = await this.calendarModel.countDocuments(query).exec();

      // Fetch calendar entries with pagination
      const calendarEntries = await this.calendarModel
        .find(query)
        .populate({
          path: 'clasesId',
          select: 'name video duration createdBy',
        })
        .populate({
          path: 'userId',
          select: 'firstName email phoneNo',
        })
        .sort({ date: 1 })
        .skip(skip)
        .limit(limit)
        .exec();

      // Get course information for each class
      const entriesWithCourse = await Promise.all(
        calendarEntries.map(async (entry) => {
          const entryObj: any = entry.toObject();
          if (entry.clasesId) {
            // Find which course this class belongs to
            const course = await this.courseModel
              .findOne({
                clases: { $in: [entry.clasesId._id] },
                isDeleted: false,
              })
              .select('title _id')
              .exec();

            if (course) {
              entryObj.course = {
                _id: course._id,
                title: course.title,
              };
            }
          }
          return entryObj;
        }),
      );

      if (!calendarEntries || calendarEntries.length === 0) {
        return {
          success: true,
          message: 'No calendar entries found',
          data: [],
          pagination: {
            page,
            limit,
            total: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPrevPage: false,
          },
        };
      }

      // Group by date
      const groupedByDate = entriesWithCourse.reduce((acc, entry) => {
        const dateKey = new Date(entry.date).toISOString().split('T')[0];
        if (!acc[dateKey]) {
          acc[dateKey] = [];
        }
        acc[dateKey].push(entry);
        return acc;
      }, {});

      const totalPages = Math.ceil(total / limit);

      return {
        success: true,
        message: 'Calendar entries retrieved successfully',
        data: groupedByDate,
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
      throw new BadRequestException(error.message);
    }
  }

  async removeFromCalendar(calendarId: string) {
    try {
      const calendar = await this.calendarModel.findById(calendarId);

      if (!calendar) {
        throw new NotFoundException('Calendar entry not found');
      }

      calendar.isDeleted = true;
      await calendar.save();

      return {
        success: true,
        message: 'Calendar entry removed successfully',
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }
}
