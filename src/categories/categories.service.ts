import {
  Injectable,
  HttpException,
  HttpStatus,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import { Category, CategoryDocument } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { AddSubCategoryDto } from './dto/add-SubCategory.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name)
    private readonly categoryModel: Model<CategoryDocument>,
  ) {}

  private cleanCategoryData(category: any) {
    if (!category) return category;

    const cleaned = category.toObject ? category.toObject() : { ...category };

    delete cleaned.__v;

    delete cleaned.id;

    if (cleaned.subCategories && Array.isArray(cleaned.subCategories)) {
      if (cleaned.subCategories.length === 0) {
        delete cleaned.subCategories;
      } else {
        cleaned.subCategories = cleaned.subCategories.map((sub: any) =>
          this.cleanCategoryData(sub),
        );
      }
    }

    return cleaned;
  }

  async create(dto: CreateCategoryDto) {
    try {
      if (dto.parentId && !isValidObjectId(dto.parentId)) {
        throw new BadRequestException('Invalid parentId format');
      }

      const created = await this.categoryModel.create({
        ...dto,
        parentId: dto.parentId ? new Types.ObjectId(dto.parentId) : undefined,
      });

      const populated = await this.categoryModel
        .findById(created._id)
        .populate({
          path: 'subCategories',
          match: { isDeleted: false },
        })
        .select('-__v')
        .lean();

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Category created successfully.',
        data: this.cleanCategoryData(populated),
      };
    } catch (error) {
      throw new HttpException(error.message, error.status || 500);
    }
  }

  async addSubCategory(dto: AddSubCategoryDto, images?: Express.Multer.File[]) {
    try {
      const { parentId, under } = dto;

      if (!isValidObjectId(parentId)) {
        throw new BadRequestException('Invalid parentId format');
      }

      let subCategories: Array<{ name: string }>;
      try {
        subCategories = typeof under === 'string' ? JSON.parse(under) : under;
      } catch (error) {
        throw new BadRequestException(
          'Invalid format for "under" field. It must be a valid JSON array string.',
        );
      }

      if (!Array.isArray(subCategories) || subCategories.length === 0) {
        throw new BadRequestException('"under" must be a non-empty array');
      }

      for (const item of subCategories) {
        if (!item || typeof item.name !== 'string' || !item.name.trim()) {
          throw new BadRequestException(
            'Each subcategory must have a valid "name" field',
          );
        }
      }

      const parent = await this.categoryModel.findById(parentId);
      if (!parent || parent.isDeleted)
        throw new NotFoundException('Parent category not found');

      const createdSubs = await this.categoryModel.insertMany(
        subCategories.map((item, index) => ({
          name: item.name,
          parentId: parent._id,
          image:
            images && images[index]
              ? `/clubmarea/subcategories/${images[index].filename}`
              : undefined,
        })),
      );

      const updatedParent = await this.categoryModel
        .findById(parent._id)
        .populate({
          path: 'subCategories',
          match: { isDeleted: false },
        })
        .select('-__v')
        .lean();

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Subcategories created successfully.',
        data: this.cleanCategoryData(updatedParent),
      };
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to create subcategories',
        error.status || 500,
      );
    }
  }

  async findAll(query: { page?: number; limit?: number } = {}) {
    try {
      const page = query.page || 1;
      const limit = query.limit || 10;
      const skip = (page - 1) * limit;

      const filterQuery = {
        isDeleted: false,
        $or: [{ parentId: { $exists: false } }, { parentId: null }],
      };

      const total = await this.categoryModel.countDocuments(filterQuery).exec();

      const categories = await this.categoryModel
        .find(filterQuery)
        .populate({
          path: 'subCategories',
          match: { isDeleted: false },
        })
        .select('-__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      const cleanedCategories = categories.map((cat) =>
        this.cleanCategoryData(cat),
      );

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Categories fetched successfully.',
        data: cleanedCategories,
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
    if (!isValidObjectId(id))
      throw new BadRequestException('Invalid category ID');

    const cat = await this.categoryModel
      .findOne({ _id: id, isDeleted: false })
      .populate({
        path: 'subCategories',
        match: { isDeleted: false },
      })
      .select('-__v')
      .lean();

    if (!cat) throw new NotFoundException('Category not found');

    return {
      statusCode: HttpStatus.OK,
      message: 'Category fetched successfully.',
      data: this.cleanCategoryData(cat),
    };
  }

  async update(id: string, dto: UpdateCategoryDto) {
    if (!isValidObjectId(id))
      throw new BadRequestException('Invalid category ID');

    const updated = await this.categoryModel
      .findByIdAndUpdate(id, dto, { new: true })
      .populate('subCategories')
      .select('-__v')
      .lean();

    if (!updated) throw new NotFoundException('Category not found');

    return {
      statusCode: HttpStatus.OK,
      message: 'Category updated successfully.',
      data: this.cleanCategoryData(updated),
    };
  }

  async remove(id: string) {
    if (!isValidObjectId(id))
      throw new BadRequestException('Invalid category ID');

    const deleted = await this.categoryModel
      .findByIdAndUpdate(
        id,
        { isDeleted: true, deletedAt: new Date() },
        { new: true },
      )
      .select('-__v')
      .lean();

    if (!deleted) throw new NotFoundException('Category not found');

    return {
      statusCode: HttpStatus.OK,
      message: 'Category deleted successfully.',
      data: this.cleanCategoryData(deleted),
    };
  }

  async deleteSubcategories(subcategoryId: string) {
    if (!isValidObjectId(subcategoryId))
      throw new BadRequestException('Invalid subcategory ID');

    const subcategory = await this.categoryModel.findOne({
      _id: subcategoryId,
      isDeleted: false,
    });

    if (!subcategory) throw new NotFoundException('Subcategory not found');

    const deleted = await this.categoryModel
      .findByIdAndUpdate(
        subcategoryId,
        { isDeleted: true, deletedAt: new Date() },
        { new: true },
      )
      .select('-__v')
      .lean();

    return {
      statusCode: HttpStatus.OK,
      message: 'Subcategory deleted successfully.',
      data: this.cleanCategoryData(deleted),
    };
  }
}
