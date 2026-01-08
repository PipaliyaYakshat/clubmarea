import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Course, CourseDocument } from './entities/course.entity';
import { User, UserDocument } from '../users/entities/user.entity';
import { Clase, ClaseDocument } from '../clases/entities/clase.entity';
import { Model, isValidObjectId, Types } from 'mongoose';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { AddClassToCollectionDto } from './dto/add-class-to-collection.dto';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Clase.name) private readonly claseModel: Model<ClaseDocument>,
  ) {}

  private async checkClassAssignedToCourse(
    claseId: string,
    excludeCourseId?: string,
  ): Promise<CourseDocument | null> {
    const query: any = {
      isDeleted: false,
      clases: { $in: [new Types.ObjectId(claseId)] },
    };

    if (excludeCourseId && isValidObjectId(excludeCourseId)) {
      query._id = { $ne: new Types.ObjectId(excludeCourseId) };
    }

    const existingCourse = await this.courseModel.findOne(query).exec();
    return existingCourse;
  }

  async create(createCourseDto: CreateCourseDto, userId: string) {
    try {
      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const user = await this.userModel.findById(userId).exec();
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const clasesIds: Types.ObjectId[] = [];
      if (createCourseDto.clases && createCourseDto.clases.length > 0) {
        for (const claseId of createCourseDto.clases) {
          if (!isValidObjectId(claseId)) {
            throw new BadRequestException(`Invalid class ID: ${claseId}`);
          }
          const clase = await this.claseModel
            .findOne({ _id: claseId, isDeleted: false })
            .exec();
          if (!clase) {
            throw new NotFoundException(`Class not found: ${claseId}`);
          }

          const existingCourse = await this.checkClassAssignedToCourse(claseId);
          if (existingCourse) {
            throw new BadRequestException(
              `Class ${claseId} is already assigned to course "${existingCourse.title}". A class can only be assigned to one course.`,
            );
          }

          clasesIds.push(claseId as any);
        }
      }

      const newCourse = new this.courseModel({
        title: createCourseDto.title,
        clases: clasesIds,
        createdBy: userId,
      });

      const savedCourse = await newCourse.save();

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Course collection created successfully.',
        data: savedCourse,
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

      const total = await this.courseModel.countDocuments(filterQuery).exec();

      const courses = await this.courseModel
        .find(filterQuery)
        .populate('clases')
        .populate('createdBy', 'firstName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec();

      const coursesWithCount = courses.map((course) => {
        const courseObj = course.toObject();
        return {
          ...courseObj,
          clasesCount: course.clases ? course.clases.length : 0,
        };
      });

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Course collections retrieved successfully.',
        data: coursesWithCount,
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
    try {
      if (!isValidObjectId(id)) {
        throw new BadRequestException('Invalid course ID.');
      }

      const course = await this.courseModel
        .findOne({ _id: id, isDeleted: false })
        .populate('clases')
        .populate('createdBy', 'firstName email')
        .exec();

      if (!course) {
        throw new NotFoundException('Course collection not found.');
      }

      course.viewCount = (course.viewCount || 0) + 1;
      await course.save();

      const clasesCount = course.clases ? course.clases.length : 0;

      return {
        statusCode: HttpStatus.OK,
        message: 'Course collection retrieved successfully.',
        data: {
          ...course.toObject(),
          clasesCount: clasesCount,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async update(id: string, updateCourseDto: UpdateCourseDto) {
    try {
      if (!isValidObjectId(id)) {
        throw new BadRequestException('Invalid course ID.');
      }

      const course = await this.courseModel
        .findOne({ _id: id, isDeleted: false })
        .exec();

      if (!course) {
        throw new NotFoundException('Course collection not found.');
      }

      if (updateCourseDto.title) {
        course.title = updateCourseDto.title;
      }

      if (updateCourseDto.clases !== undefined) {
        const clasesIds: Types.ObjectId[] = [];
        for (const claseId of updateCourseDto.clases) {
          if (!isValidObjectId(claseId)) {
            throw new BadRequestException(`Invalid class ID: ${claseId}`);
          }
          const clase = await this.claseModel
            .findOne({ _id: claseId, isDeleted: false })
            .exec();
          if (!clase) {
            throw new NotFoundException(`Class not found: ${claseId}`);
          }

          const existingCourse = await this.checkClassAssignedToCourse(
            claseId,
            id,
          );
          if (existingCourse) {
            throw new BadRequestException(
              `Class ${claseId} is already assigned to course "${existingCourse.title}". A class can only be assigned to one course.`,
            );
          }

          clasesIds.push(claseId as any);
        }
        course.clases = clasesIds;
      }

      const updatedCourse = await course.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'Course collection updated successfully.',
        data: updatedCourse,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async remove(id: string) {
    try {
      if (!isValidObjectId(id)) {
        throw new BadRequestException('Invalid course ID.');
      }

      const course = await this.courseModel.findByIdAndUpdate(
        id,
        { isDeleted: true },
        { new: true },
      );

      if (!course) {
        throw new NotFoundException('Course collection not found.');
      }

      return {
        statusCode: HttpStatus.OK,
        message: 'Course collection deleted successfully.',
        data: course,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async addClassInCollection(id: string, addClassDto: AddClassToCollectionDto) {
    try {
      if (!isValidObjectId(id)) {
        throw new BadRequestException('Invalid course ID.');
      }

      const course = await this.courseModel
        .findOne({ _id: id, isDeleted: false })
        .exec();

      if (!course) {
        throw new NotFoundException('Course collection not found.');
      }

      const clasesIds: Types.ObjectId[] = [];
      for (const claseId of addClassDto.clases) {
        if (!isValidObjectId(claseId)) {
          throw new BadRequestException(`Invalid class ID: ${claseId}`);
        }
        const clase = await this.claseModel
          .findOne({ _id: claseId, isDeleted: false })
          .exec();
        if (!clase) {
          throw new NotFoundException(`Class not found: ${claseId}`);
        }

        const existingIndex = course.clases.findIndex(
          (existingId) => existingId.toString() === claseId,
        );
        if (existingIndex !== -1) {
          continue;
        }

        const existingCourse = await this.checkClassAssignedToCourse(
          claseId,
          id,
        );
        if (existingCourse) {
          throw new BadRequestException(
            `Class ${claseId} is already assigned to course "${existingCourse.title}". A class can only be assigned to one course.`,
          );
        }

        clasesIds.push(claseId as any);
      }

      course.clases = [...course.clases, ...clasesIds];
      const updatedCourse = await course.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'Classes added to collection successfully.',
        data: updatedCourse,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async toggleFavoriteCourse(courseId: string, userId: string) {
    try {
      if (!isValidObjectId(courseId)) {
        throw new BadRequestException('Invalid course ID.');
      }

      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const course = await this.courseModel
        .findOne({ _id: courseId, isDeleted: false })
        .exec();
      if (!course) {
        throw new NotFoundException('Course collection not found.');
      }

      const user = await this.userModel.findById(userId).exec();
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const favoriteIndex = user.favoriteCourses.findIndex(
        (favId) => favId.toString() === courseId,
      );

      if (favoriteIndex > -1) {
        user.favoriteCourses.splice(favoriteIndex, 1);
        await user.save();
        return {
          statusCode: HttpStatus.OK,
          message: 'Course collection removed from favorites successfully.',
          data: { isFavorite: false },
        };
      } else {
        user.favoriteCourses.push(courseId as any);
        await user.save();
        return {
          statusCode: HttpStatus.OK,
          message: 'Course collection added to favorites successfully.',
          data: { isFavorite: true },
        };
      }
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getFavouritesCollection(
    userId: string,
    page: number = 1,
    limit: number = 5,
  ) {
    try {
      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const user = await this.userModel.findById(userId).exec();
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const skip = (page - 1) * limit;

      const filterQuery = {
        _id: { $in: user.favoriteCourses },
        isDeleted: false,
      };

      const total = await this.courseModel.countDocuments(filterQuery).exec();

      const favoriteCourses = await this.courseModel
        .find(filterQuery)
        .populate('clases')
        .populate('createdBy', 'firstName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec();

      const coursesWithCount = favoriteCourses.map((course) => {
        const courseObj = course.toObject();
        return {
          ...courseObj,
          clasesCount: course.clases ? course.clases.length : 0,
        };
      });

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Favorite course collections retrieved successfully.',
        data: coursesWithCount,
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

  async getUnFavouriteCollection(
    userId: string,
    page: number = 1,
    limit: number = 5,
  ) {
    try {
      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const user = await this.userModel.findById(userId).exec();
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const skip = (page - 1) * limit;

      const filterQuery = {
        _id: { $nin: user.favoriteCourses },
        isDeleted: false,
      };

      const total = await this.courseModel.countDocuments(filterQuery).exec();

      const unfavoriteCourses = await this.courseModel
        .find(filterQuery)
        .populate('clases')
        .populate('createdBy', 'firstName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec();

      const coursesWithCount = unfavoriteCourses.map((course) => {
        const courseObj = course.toObject();
        return {
          ...courseObj,
          clasesCount: course.clases ? course.clases.length : 0,
        };
      });

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Unfavorite course collections retrieved successfully.',
        data: coursesWithCount,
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

  async joinCourse(courseId: string, userId: string) {
    try {
      if (!isValidObjectId(courseId)) {
        throw new BadRequestException('Invalid course ID.');
      }

      const course = await this.courseModel.findOne({
        _id: courseId,
        isDeleted: false,
      });
      if (!course) {
        throw new NotFoundException('Course not found.');
      }

      const user = await this.userModel.findById(userId);
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const alreadyJoined = user.joinedCourses.some(
        (cid) => cid.toString() === courseId,
      );

      if (alreadyJoined) {
        return {
          statusCode: HttpStatus.OK,
          message: 'Course already joined.',
          data: { isJoined: true },
        };
      }

      user.joinedCourses.push(courseId as any);
      await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'Course joined successfully.',
        data: { isJoined: true },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getJoinedCourseClasses(userId: string) {
    try {
      const user = await this.userModel.findById(userId);
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      if (!user.joinedCourses.length) {
        return {
          statusCode: HttpStatus.OK,
          message: 'Joined course classes fetched successfully.',
          data: {
            courses: [],
            totalCourses: 0,
            totalClasses: 0,
          },
        };
      }

      const uniqueCourseIds = [
        ...new Set(user.joinedCourses.map((id) => id.toString())),
      ].map((id) => new Types.ObjectId(id));

      const courses = await this.courseModel
        .find({ _id: { $in: uniqueCourseIds }, isDeleted: false })
        .populate('clases')
        .exec();

      const formattedCourses = courses.map((course) => ({
        _id: course._id,
        title: course.title,
        clasesCount: Array.isArray(course.clases) ? course.clases.length : 0,
        clases: course.clases,
      }));

      const totalClasses = formattedCourses.reduce(
        (sum, course) => sum + course.clasesCount,
        0,
      );

      return {
        statusCode: HttpStatus.OK,
        message: 'Joined course classes fetched successfully.',
        data: {
          courses: formattedCourses,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getLatestJoinedCourse(userId: string) {
    try {
      const user = await this.userModel.findById(userId).select('joinedCourses');
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      if (!user.joinedCourses.length) {
        return {
          statusCode: HttpStatus.OK,
          message: 'No joined courses found.',
          data: null,
        };
      }

      const latestCourseId =
        user.joinedCourses[user.joinedCourses.length - 1].toString();

      const course = await this.courseModel
        .findOne({ _id: latestCourseId, isDeleted: false })
        .populate('clases')
        .populate('createdBy', 'firstName email')
        .exec();

      if (!course) {
        return {
          statusCode: HttpStatus.OK,
          message: 'No joined courses found.',
          data: null,
        };
      }

      const formattedCourse = {
        _id: course._id,
        title: course.title,
        clasesCount: Array.isArray(course.clases) ? course.clases.length : 0,
        clases: course.clases,
        createdBy: course.createdBy,
      };

      return {
        statusCode: HttpStatus.OK,
        message: 'Latest joined course fetched successfully.',
        data: formattedCourse,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
