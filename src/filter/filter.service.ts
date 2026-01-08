import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Clase, ClaseDocument } from '../clases/entities/clase.entity';
import { Course, CourseDocument } from '../courses/entities/course.entity';
import {
  Category,
  CategoryDocument,
} from '../categories/entities/category.entity';
import { User, UserDocument } from '../users/entities/user.entity';
import { FilterByNameDto, SelectType } from './dto/filter-by-name.dto';

@Injectable()
export class FilterService {
  constructor(
    @InjectModel(Clase.name)
    private readonly claseModel: Model<ClaseDocument>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Category.name)
    private readonly categoryModel: Model<CategoryDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  private parseDurationRange(durationRange: string): {
    min: number;
    max: number | null;
  } {
    if (durationRange === '45+ min') {
      return { min: 45, max: null };
    }

    const match = durationRange.match(/(\d+)-(\d+)\s*min/);
    if (match) {
      return { min: parseInt(match[1], 10), max: parseInt(match[2], 10) };
    }

    return { min: 0, max: null };
  }

  private async findCategoryIdsByNames(
    categoryName: string,
  ): Promise<Types.ObjectId[]> {
    const categories = await this.categoryModel
      .find({
        name: new RegExp(categoryName, 'i'),
        isDeleted: false,
      })
      .select('_id')
      .exec();

    return categories.map((cat): Types.ObjectId => cat._id as Types.ObjectId);
  }

  private async findSubCategoryIdsByNames(
    parentCategoryName: string,
    subCategoryName: string,
  ): Promise<Types.ObjectId[]> {
    const parentCategory = await this.categoryModel
      .findOne({
        name: new RegExp(parentCategoryName, 'i'),
        isDeleted: false,
        $or: [{ parentId: { $exists: false } }, { parentId: null }],
      })
      .exec();

    if (!parentCategory) {
      return [];
    }

    const subCategories = await this.categoryModel
      .find({
        parentId: parentCategory._id,
        name: new RegExp(subCategoryName, 'i'),
        isDeleted: false,
      })
      .select('_id')
      .exec();

    return subCategories.map(
      (cat): Types.ObjectId => cat._id as Types.ObjectId,
    );
  }

  private async findUserIdsByNames(
    userName: string,
  ): Promise<Types.ObjectId[]> {
    const users = await this.userModel
      .find({
        firstName: new RegExp(userName, 'i'),
        isDeleted: false,
      })
      .select('_id')
      .exec();

    return users.map((user): Types.ObjectId => user._id as Types.ObjectId);
  }

  async getFilterData(query: FilterByNameDto) {
    try {
      const page = query.page || 1;
      const limit = query.limit || 10;
      const skip = (page - 1) * limit;

      const classFilter: any = {
        isDeleted: false,
      };
      if (query.className) {
        classFilter.name = { $regex: query.className, $options: 'i' };
      }

      if (query.duration) {
        const { min, max } = this.parseDurationRange(query.duration);
        if (max !== null) {
          classFilter.duration = { $gte: min, $lte: max };
        } else {
          classFilter.duration = { $gte: min };
        }
      }

      const allCategoryIds: Types.ObjectId[] = [];

      if (query.intensity) {
        const intensityCategoryIds = await this.findSubCategoryIdsByNames(
          'Intensidad',
          query.intensity,
        );
        allCategoryIds.push(...intensityCategoryIds);
      }

      if (query.objectiveByArea) {
        const objectiveCategoryIds = await this.findSubCategoryIdsByNames(
          'Objetivo por área',
          query.objectiveByArea,
        );
        allCategoryIds.push(...objectiveCategoryIds);
      }

      if (query.categories) {
        const categoryIds = await this.findSubCategoryIdsByNames(
          'Categorías',
          query.categories,
        );
        allCategoryIds.push(...categoryIds);
      }

      if (query.equipment) {
        const equipmentCategoryIds = await this.findSubCategoryIdsByNames(
          'Equipo',
          query.equipment,
        );
        allCategoryIds.push(...equipmentCategoryIds);
      }

      if (query.coaches) {
        const coachCategoryIds = await this.findSubCategoryIdsByNames(
          'Entrenadoras',
          query.coaches,
        );
        allCategoryIds.push(...coachCategoryIds);
      }

      if (allCategoryIds.length > 0) {
        classFilter.categories = { $in: allCategoryIds };
      }

      const courseFilter: any = {
        isDeleted: false,
      };

      if (query.courseName) {
        courseFilter.title = { $regex: query.courseName, $options: 'i' };
      }

      if (query.categories) {
        const categoryIds = await this.findSubCategoryIdsByNames(
          'Categorías',
          query.categories,
        );

        if (categoryIds.length > 0) {
          const classesWithCategories = await this.claseModel
            .find({
              categories: { $in: categoryIds },
              isDeleted: false,
            })
            .select('_id')
            .exec();

          const classIds = classesWithCategories.map((c) => c._id);

          if (classIds.length > 0) {
            courseFilter.clases = { $in: classIds };
          } else {
            courseFilter._id = { $in: [] };
          }
        }
      }

      if (query.intensity) {
        const intensityCategoryIds = await this.findSubCategoryIdsByNames(
          'Intensidad',
          query.intensity,
        );

        if (intensityCategoryIds.length > 0) {
          const classesWithIntensity = await this.claseModel
            .find({
              categories: { $in: intensityCategoryIds },
              isDeleted: false,
            })
            .select('_id')
            .exec();

          const classIds = classesWithIntensity.map((c) => c._id);

          if (classIds.length > 0) {
            if (courseFilter.clases) {
              const existingClassIds = Array.isArray(courseFilter.clases.$in)
                ? (courseFilter.clases.$in as Types.ObjectId[])
                : [];
              const classIdsStr = classIds.map((id: Types.ObjectId) => id.toString());
              courseFilter.clases.$in = existingClassIds.filter(
                (id: Types.ObjectId) => classIdsStr.includes(id.toString()),
              );
            } else {
              courseFilter.clases = { $in: classIds };
            }
          } else {
            courseFilter._id = { $in: [] };
          }
        }
      }

      if (query.objectiveByArea) {
        const objectiveCategoryIds = await this.findSubCategoryIdsByNames(
          'Objetivo por área',
          query.objectiveByArea,
        );

        if (objectiveCategoryIds.length > 0) {
          const classesWithObjective = await this.claseModel
            .find({
              categories: { $in: objectiveCategoryIds },
              isDeleted: false,
            })
            .select('_id')
            .exec();

          const classIds = classesWithObjective.map((c) => c._id);

          if (classIds.length > 0) {
            if (courseFilter.clases) {
              const existingClassIds = Array.isArray(courseFilter.clases.$in)
                ? (courseFilter.clases.$in as Types.ObjectId[])
                : [];
              const classIdsStr = classIds.map((id: Types.ObjectId) => id.toString());
              courseFilter.clases.$in = existingClassIds.filter(
                (id: Types.ObjectId) => classIdsStr.includes(id.toString()),
              );
            } else {
              courseFilter.clases = { $in: classIds };
            }
          } else {
            courseFilter._id = { $in: [] };
          }
        }
      }

      if (query.equipment) {
        const equipmentCategoryIds = await this.findSubCategoryIdsByNames(
          'Equipo',
          query.equipment,
        );

        if (equipmentCategoryIds.length > 0) {
          const classesWithEquipment = await this.claseModel
            .find({
              categories: { $in: equipmentCategoryIds },
              isDeleted: false,
            })
            .select('_id')
            .exec();

          const classIds = classesWithEquipment.map((c) => c._id);

          if (classIds.length > 0) {
            if (courseFilter.clases) {
              const existingClassIds = Array.isArray(courseFilter.clases.$in)
                ? (courseFilter.clases.$in as Types.ObjectId[])
                : [];
              const classIdsStr = classIds.map((id: Types.ObjectId) => id.toString());
              courseFilter.clases.$in = existingClassIds.filter(
                (id: Types.ObjectId) => classIdsStr.includes(id.toString()),
              );
            } else {
              courseFilter.clases = { $in: classIds };
            }
          } else {
            courseFilter._id = { $in: [] };
          }
        }
      }

      if (query.duration) {
        const { min, max } = this.parseDurationRange(query.duration);
        const durationFilter: any = { isDeleted: false };
        if (max !== null) {
          durationFilter.duration = { $gte: min, $lte: max };
        } else {
          durationFilter.duration = { $gte: min };
        }

        const classesWithDuration = await this.claseModel
          .find(durationFilter)
          .select('_id')
          .exec();

        const classIds = classesWithDuration.map((c) => c._id);

        if (classIds.length > 0) {
          if (courseFilter.clases) {
            const existingClassIds = Array.isArray(courseFilter.clases.$in)
              ? (courseFilter.clases.$in as Types.ObjectId[])
              : [];
            const classIdsStr = classIds.map((id: Types.ObjectId) => id.toString());
            courseFilter.clases.$in = existingClassIds.filter(
              (id: Types.ObjectId) => classIdsStr.includes(id.toString()),
            );
          } else {
            courseFilter.clases = { $in: classIds };
          }
        } else {
          courseFilter._id = { $in: [] };
        }
      }

      if (query.coaches) {
        const coachCategoryIds = await this.findSubCategoryIdsByNames(
          'Entrenadoras',
          query.coaches,
        );

        if (coachCategoryIds.length > 0) {
          const classesWithCoaches = await this.claseModel
            .find({
              categories: { $in: coachCategoryIds },
              isDeleted: false,
            })
            .select('_id')
            .exec();

          const classIds = classesWithCoaches.map((c) => c._id);

          if (classIds.length > 0) {
            if (courseFilter.clases) {
              const existingClassIds = Array.isArray(courseFilter.clases.$in)
                ? (courseFilter.clases.$in as Types.ObjectId[])
                : [];
              const classIdsStr = classIds.map((id: Types.ObjectId) => id.toString());
              courseFilter.clases.$in = existingClassIds.filter(
                (id: Types.ObjectId) => classIdsStr.includes(id.toString()),
              );
            } else {
              courseFilter.clases = { $in: classIds };
            }
          } else {
            courseFilter._id = { $in: [] };
          }
        }
      }

      const results: any = {
        classes: null,
        courses: null,
      };

      if (query.select === SelectType.CLASS || !query.select) {
        const totalClasses = await this.claseModel
          .countDocuments(classFilter)
          .exec();
        const classes = await this.claseModel
          .find(classFilter)
          .populate('categories')
          .populate('createdBy', 'firstName email profileImage')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec();

        results.classes = {
          data: classes,
          total: totalClasses,
          page,
          limit,
          totalPages: Math.ceil(totalClasses / limit),
          hasNextPage: page < Math.ceil(totalClasses / limit),
          hasPrevPage: page > 1,
        };
      }

      if (query.select === SelectType.COURSE || !query.select) {
        const totalCourses = await this.courseModel
          .countDocuments(courseFilter)
          .exec();
        const courses = await this.courseModel
          .find(courseFilter)
          .populate('clases')
          .populate('createdBy', 'firstName email profileImage')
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

        results.courses = {
          data: coursesWithCount,
          total: totalCourses,
          page,
          limit,
          totalPages: Math.ceil(totalCourses / limit),
          hasNextPage: page < Math.ceil(totalCourses / limit),
          hasPrevPage: page > 1,
        };
      }

      return {
        statusCode: HttpStatus.OK,
        message: 'Filtered data retrieved successfully',
        data: results,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
