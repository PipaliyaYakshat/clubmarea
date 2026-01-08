import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Patch,
  UseGuards,
  Query,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { AddSubCategoryDto } from './dto/add-SubCategory.dto';
import { FindAllCategoriesDto } from './dto/find-all-categories.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiQuery,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiConsumes,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/lib/jwt-auth.guard';
import { RolesGuard } from '../auth/lib/roles.guard';
import { Roles } from '../auth/lib/roles.decorator';
import { FilesInterceptor } from '@nestjs/platform-express';
import { multerSubcategoryImageOptions } from '../common/multer.service';

@ApiTags('Categories')
@Controller('categories')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @Roles('admin')
  @ApiOperation({
    summary: 'Create a main category or subcategory',
  })
  @ApiResponse({ status: 201, description: 'Category created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid parentId format' })
  create(@Body() dto: CreateCategoryDto) {
    return this.categoriesService.create(dto);
  }

  @Post('addSubCategory')
  @Roles('admin')
  @UseInterceptors(
    FilesInterceptor('images', 10, multerSubcategoryImageOptions),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: AddSubCategoryDto })
  @ApiOperation({
    summary: 'Add multiple subcategories to a parent category',
  })
  @ApiResponse({
    status: 201,
    description: 'Subcategories created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid parentId format or invalid under array format',
  })
  @ApiResponse({ status: 404, description: 'Parent category not found' })
  addSubCategory(
    @Body() dto: AddSubCategoryDto,
    @UploadedFiles() images?: Express.Multer.File[],
  ) {
    return this.categoriesService.addSubCategory(dto, images);
  }

  @Get()
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (starts from 1, default 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of items per page (default 10)',
    example: 10,
  })
  findAll(@Query() query: FindAllCategoriesDto) {
    return this.categoriesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.categoriesService.findOne(id);
  }

  @Patch(':id')
  @Roles('admin')
  update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.categoriesService.update(id, dto);
  }

  @Delete('sub/:subcategoryId')
  @Roles('admin')
  deleteSubcategories(@Param('subcategoryId') subcategoryId: string) {
    return this.categoriesService.deleteSubcategories(subcategoryId);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
