import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Clase, ClaseDocument } from './entities/clase.entity';
import { User, UserDocument } from '../users/entities/user.entity';
import { Course, CourseDocument } from '../courses/entities/course.entity';
import {
  Category,
  CategoryDocument,
} from '../categories/entities/category.entity';
import { Model, isValidObjectId, Types } from 'mongoose';
import { CreateClaseDto } from './dto/create-clase.dto';
import { UpdateClaseDto } from './dto/update-clase.dto';
import { UploadVideoDto } from './dto/upload-video.dto';
import { AddCategoryInClassDto } from './dto/add-category-in-class.dto';
import { DeleteCategoryInClassDto } from './dto/delete-category-in-class.dto';
import { FindAllClasesDto } from './dto/find-all-clases.dto';

@Injectable()
export class ClasesService {
  constructor(
    @InjectModel(Clase.name) private readonly claseModel: Model<ClaseDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Category.name)
    private readonly categoryModel: Model<CategoryDocument>,
  ) { }

  private async getAssignedClassIds(): Promise<Types.ObjectId[]> {
    const courses = await this.courseModel
      .find({ isDeleted: false })
      .select('clases')
      .exec();

    const assignedClassIds = new Set<string>();
    courses.forEach((course) => {
      if (course.clases && course.clases.length > 0) {
        course.clases.forEach((claseId) => {
          assignedClassIds.add(claseId.toString());
        });
      }
    });

    return Array.from(assignedClassIds).map((id) => new Types.ObjectId(id));
  }

  async findAll(query: FindAllClasesDto = {}) {
    try {
      const assignedClassIds = await this.getAssignedClassIds();

      const page = query.page || 1;
      const limit = query.limit || 10;
      const skip = (page - 1) * limit;

      const filterQuery: any = {
        isDeleted: false,
        _id: { $nin: assignedClassIds },
      };

      const total = await this.claseModel.countDocuments(filterQuery).exec();

      const clases = await this.claseModel
        .find(filterQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec();

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Classes received successfully.',
        data: clases,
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
        throw new BadRequestException('Invalid class ID.');
      }

      const clase = await this.claseModel
        .findOne({ _id: id, isDeleted: false })
        .exec();

      if (!clase) {
        throw new NotFoundException('Class not found.');
      }

      return {
        statusCode: HttpStatus.OK,
        message: 'Class information received successfully.',
        data: clase,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async update(
    id: string,
    updateClaseDto: UpdateClaseDto,
    video?: Express.Multer.File,
  ) {
    try {
      if (!isValidObjectId(id)) {
        throw new BadRequestException('Invalid class ID.');
      }

      const clase = await this.claseModel
        .findOne({ _id: id, isDeleted: false })
        .exec();

      if (!clase) {
        throw new NotFoundException('Class not found.');
      }

      if (updateClaseDto.name) clase.name = updateClaseDto.name;

      if (video) {
        const videoPath = `/clubmarea/videos/${video.filename}`;
        clase.video = videoPath;
      } else if (
        updateClaseDto.video &&
        typeof updateClaseDto.video === 'string'
      ) {
        clase.video = updateClaseDto.video;
      }
      if (
        updateClaseDto.duration !== undefined &&
        updateClaseDto.duration !== null
      ) {
        const durationValue =
          typeof updateClaseDto.duration === 'string'
            ? parseInt(updateClaseDto.duration, 10)
            : (updateClaseDto.duration as any);

        if (isNaN(durationValue)) {
          throw new BadRequestException('Duration must be a valid number.');
        }

        clase.duration = durationValue;
      }

      const updatedClase = await clase.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'Class updated successfully.',
        data: updatedClase,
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
        throw new BadRequestException('Invalid class ID.');
      }

      const clase = await this.claseModel.findByIdAndUpdate(
        id,
        { isDeleted: true },
        { new: true },
      );

      if (!clase) {
        throw new NotFoundException('Class not found.');
      }

      return {
        statusCode: HttpStatus.OK,
        message: 'Class soft deleted successfully.',
        data: clase,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async uploadVideo(
    uploadVideoDto: UploadVideoDto,
    video: Express.Multer.File,
    userId: string,
  ) {
    try {
      if (!video) {
        throw new BadRequestException('Video file is required.');
      }

      if (!uploadVideoDto.name) {
        throw new BadRequestException('Class name is required.');
      }

      if (!uploadVideoDto.duration) {
        throw new BadRequestException('Duration is required.');
      }

      const videoPath = `/clubmarea/videos/${video.filename}`;

      const duration =
        typeof uploadVideoDto.duration === 'string'
          ? parseInt(uploadVideoDto.duration, 10)
          : uploadVideoDto.duration;

      if (isNaN(duration)) {
        throw new BadRequestException('Duration must be a valid number.');
      }

      const createClaseDto: CreateClaseDto = {
        name: uploadVideoDto.name,
        video: videoPath,
        duration: duration,
      };

      const newClase = new this.claseModel({
        ...createClaseDto,
        createdBy: userId,
      });
      const savedClase = await newClase.save();

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Video uploaded and class created successfully.',
        data: savedClase,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async toggleFavoriteClass(classId: string, userId: string) {
    try {
      if (!isValidObjectId(classId)) {
        throw new BadRequestException('Invalid class ID.');
      }

      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const clase = await this.claseModel
        .findOne({ _id: classId, isDeleted: false })
        .exec();
      if (!clase) {
        throw new NotFoundException('Class not found.');
      }

      const user = await this.userModel.findById(userId).exec();
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const favoriteIndex = user.favoriteClasses.findIndex(
        (favId) => favId.toString() === classId,
      );

      if (favoriteIndex > -1) {
        user.favoriteClasses.splice(favoriteIndex, 1);
        await user.save();
        return {
          statusCode: HttpStatus.OK,
          message: 'Class removed from favorites successfully.',
          data: { isFavorite: false },
        };
      } else {
        user.favoriteClasses.push(classId as any);
        await user.save();
        return {
          statusCode: HttpStatus.OK,
          message: 'Class added to favorites successfully.',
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

  async getFavoritesClass(userId: string, page: number = 1, limit: number = 5) {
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
        _id: { $in: user.favoriteClasses },
        isDeleted: false,
      };

      const total = await this.claseModel.countDocuments(filterQuery).exec();

      const favoriteClasses = await this.claseModel
        .find(filterQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec();

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Favorite classes retrieved successfully.',
        data: favoriteClasses,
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

  async getUnFavoriteClass(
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

      const assignedClassIds = await this.getAssignedClassIds();

      const excludedClassIds = [
        ...user.favoriteClasses.map((id) =>
          typeof id === 'string' ? new Types.ObjectId(id) : id,
        ),
        ...assignedClassIds,
      ];

      const skip = (page - 1) * limit;

      const filterQuery = {
        _id: { $nin: excludedClassIds },
        isDeleted: false,
      };

      const total = await this.claseModel.countDocuments(filterQuery).exec();

      const unfavoriteClasses = await this.claseModel
        .find(filterQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec();

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Unfavorite classes retrieved successfully.',
        data: unfavoriteClasses,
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

  async markClassAsCompleted(classId: string, userId: string) {
    try {
      if (!isValidObjectId(classId)) {
        throw new BadRequestException('Invalid class ID.');
      }

      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const clase = await this.claseModel
        .findOne({ _id: classId, isDeleted: false })
        .exec();
      if (!clase) {
        throw new NotFoundException('Class not found.');
      }

      const user = await this.userModel.findById(userId).exec();
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const completedIndex = user.completedClasses.findIndex(
        (completedId) => completedId.toString() === classId,
      );

      if (completedIndex > -1) {
        throw new BadRequestException('This class is already completed.');
      }

      user.completedClasses.push(classId as any);
      user.points = (user.points || 0) + 5;
      await user.save();
      return {
        statusCode: HttpStatus.OK,
        message: 'Class marked as completed successfully.',
        data: { isCompleted: true, pointsAwarded: 5, totalPoints: user.points },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getCompletedClassesCount(userId: string) {
    try {
      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const user = await this.userModel.findById(userId).exec();
      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const completedClasses = await this.claseModel
        .find({
          _id: { $in: user.completedClasses },
          isDeleted: false,
        })
        .exec();

      const count = completedClasses.length;

      return {
        statusCode: HttpStatus.OK,
        message: 'Completed classes count retrieved successfully.',
        data: {
          count: count,
          completedClasses: completedClasses,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async addCategoryInClass(
    classId: string,
    addCategoryDto: AddCategoryInClassDto,
  ) {
    try {
      if (!isValidObjectId(classId)) {
        throw new BadRequestException('Invalid class ID.');
      }

      const invalidIds = addCategoryDto.categoryIds.filter(
        (id) => !isValidObjectId(id),
      );
      if (invalidIds.length > 0) {
        throw new BadRequestException(
          `Invalid category ID(s): ${invalidIds.join(', ')}`,
        );
      }

      const uniqueCategoryIds = [...new Set(addCategoryDto.categoryIds)];
      if (uniqueCategoryIds.length !== addCategoryDto.categoryIds.length) {
        throw new BadRequestException('Duplicate category IDs in request.');
      }

      const clase = await this.claseModel
        .findOne({ _id: classId, isDeleted: false })
        .exec();

      if (!clase) {
        throw new NotFoundException('Class not found.');
      }

      const categories = await this.categoryModel
        .find({
          _id: { $in: addCategoryDto.categoryIds },
          isDeleted: false,
        })
        .exec();

      if (categories.length !== addCategoryDto.categoryIds.length) {
        const foundIds = categories.map((cat) => String(cat._id));
        const notFoundIds = addCategoryDto.categoryIds.filter(
          (id) => !foundIds.includes(id),
        );
        throw new NotFoundException(
          `Category not found: ${notFoundIds.join(', ')}`,
        );
      }

      const existingCategoryIds = clase.categories.map((catId) =>
        catId.toString(),
      );

      const newCategoryIds = addCategoryDto.categoryIds.filter(
        (id) => !existingCategoryIds.includes(id),
      );

      if (newCategoryIds.length === 0) {
        throw new BadRequestException(
          'All specified categories are already assigned to this class.',
        );
      }

      const newCategoryObjectIds = newCategoryIds.map(
        (id) => new Types.ObjectId(id),
      );
      clase.categories.push(...newCategoryObjectIds);
      const updatedClase = await clase.save();

      const populatedClase = await this.claseModel
        .findById(updatedClase._id)
        .populate('categories')
        .exec();

      const skippedCount =
        addCategoryDto.categoryIds.length - newCategoryIds.length;
      const message =
        skippedCount > 0
          ? `${newCategoryIds.length} category/categories added successfully. ${skippedCount} category/categories were already assigned.`
          : `${newCategoryIds.length} category/categories added successfully.`;

      return {
        statusCode: HttpStatus.OK,
        message: message,
        data: populatedClase,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async deleteCategoryInClass(
    classId: string,
    deleteCategoryDto: DeleteCategoryInClassDto,
  ) {
    try {
      if (!isValidObjectId(classId)) {
        throw new BadRequestException('Invalid class ID.');
      }

      if (!isValidObjectId(deleteCategoryDto.categoryId)) {
        throw new BadRequestException('Invalid category ID.');
      }

      const clase = await this.claseModel
        .findOne({ _id: classId, isDeleted: false })
        .exec();

      if (!clase) {
        throw new NotFoundException('Class not found.');
      }

      const categoryIndex = clase.categories.findIndex(
        (catId) => catId.toString() === deleteCategoryDto.categoryId,
      );

      if (categoryIndex === -1) {
        throw new NotFoundException('Category is not assigned to this class.');
      }

      clase.categories.splice(categoryIndex, 1);
      const updatedClase = await clase.save();

      const populatedClase = await this.claseModel
        .findById(updatedClase._id)
        .populate('categories')
        .exec();

      return {
        statusCode: HttpStatus.OK,
        message: 'Category removed from class successfully.',
        data: populatedClase,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
