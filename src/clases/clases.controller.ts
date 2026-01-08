import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  Query,
} from '@nestjs/common';
import { ClasesService } from './clases.service';
import { UpdateClaseDto } from './dto/update-clase.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/lib/jwt-auth.guard';
import { RolesGuard } from 'src/auth/lib/roles.guard';
import { Roles } from 'src/auth/lib/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerVideoOptions } from '../common/multer.service';
import { UploadVideoDto } from './dto/upload-video.dto';
import { AddCategoryInClassDto } from './dto/add-category-in-class.dto';
import { DeleteCategoryInClassDto } from './dto/delete-category-in-class.dto';
import { FindAllClasesDto } from './dto/find-all-clases.dto';

@ApiTags('Clases Controller')
@Controller('clases')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class ClasesController {
  constructor(private readonly clasesService: ClasesService) {}

  @Post('video')
  @Roles('admin')
  @UseInterceptors(FileInterceptor('video', multerVideoOptions))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadVideoDto })
  async uploadVideo(
    @Body() uploadVideoDto: UploadVideoDto,
    @UploadedFile() video: Express.Multer.File,
    @Req() req,
  ) {
    const userId = req.user.id;
    return await this.clasesService.uploadVideo(
      uploadVideoDto,
      video,
      userId,
    );
  }

  @Get()
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (starts from 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of items per page',
  })
  findAll(@Query() query: FindAllClasesDto) {
    return this.clasesService.findAll(query);
  }

  @Get('favorites')
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (starts from 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of items per page',
    example: 5,
  })
  async getFavoritesClass(
    @Req() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user.id;
    const pageNumber = page ? parseInt(page, 10) || 1 : 1;
    const limitNumber = limit ? parseInt(limit, 10) || 5 : 5;
    return await this.clasesService.getFavoritesClass(
      userId,
      pageNumber,
      limitNumber,
    );
  }

  @Get('unfavorites')
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (starts from 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of items per page',
    example: 5,
  })
  async getUnFavoriteClass(
    @Req() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user.id;
    const pageNumber = page ? parseInt(page, 10) || 1 : 1;
    const limitNumber = limit ? parseInt(limit, 10) || 5 : 5;
    return await this.clasesService.getUnFavoriteClass(
      userId,
      pageNumber,
      limitNumber,
    );
  }

  @Get('completed/count')
  async getCompletedClassesCount(@Req() req) {
    const userId = req.user.id;
    return await this.clasesService.getCompletedClassesCount(userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.clasesService.findOne(id);
  }

  @Post(':id/categories')
  @Roles('admin')
  async addCategoryInClass(
    @Param('id') id: string,
    @Body() addCategoryDto: AddCategoryInClassDto,
  ) {
    return await this.clasesService.addCategoryInClass(id, addCategoryDto);
  }

  @Delete(':id/categories/:categoryId')
  @Roles('admin')
  async deleteCategoryInClass(
    @Param('id') id: string,
    @Param('categoryId') categoryId: string,
  ) {
    const deleteCategoryDto: DeleteCategoryInClassDto = { categoryId };
    return await this.clasesService.deleteCategoryInClass(
      id,
      deleteCategoryDto,
    );
  }

  @Post(':id/favorite')
  async toggleFavoriteClass(@Param('id') id: string, @Req() req) {
    const userId = req.user.id;
    return await this.clasesService.toggleFavoriteClass(id, userId);
  }

  @Post(':id/complete')
  async markClassAsCompleted(@Param('id') id: string, @Req() req) {
    const userId = req.user.id;
    return await this.clasesService.markClassAsCompleted(id, userId);
  }

  @Patch(':id')
  @Roles('admin')
  @UseInterceptors(FileInterceptor('video', multerVideoOptions))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UpdateClaseDto })
  async update(
    @Param('id') id: string,
    @Body() updateClaseDto: UpdateClaseDto,
    @UploadedFile() video?: Express.Multer.File,
  ) {
    return await this.clasesService.update(id, updateClaseDto, video);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.clasesService.remove(id);
  }
}
