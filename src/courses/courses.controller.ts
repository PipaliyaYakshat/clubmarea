import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { AddClassToCollectionDto } from './dto/add-class-to-collection.dto';
import { FindAllCoursesDto } from './dto/find-all-courses.dto';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/lib/jwt-auth.guard';
import { RolesGuard } from 'src/auth/lib/roles.guard';
import { Roles } from 'src/auth/lib/roles.decorator';

@ApiTags('Courses Controller')
@Controller('courses')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) { }

  @Post()
  @Roles('admin')
  create(@Body() createCourseDto: CreateCourseDto, @Req() req) {
    const userId = req.user.id;
    return this.coursesService.create(createCourseDto, userId);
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
  getAllCollections(@Query() query: FindAllCoursesDto) {
    return this.coursesService.findAll(query);
  }

  @Get('favorites/my')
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
  getFavouritesCollection(
    @Req() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user.id;
    const pageNumber = page ? parseInt(page, 10) || 1 : 1;
    const limitNumber = limit ? parseInt(limit, 10) || 5 : 5;
    return this.coursesService.getFavouritesCollection(
      userId,
      pageNumber,
      limitNumber,
    );
  }

  @Get('unfavorites/my')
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
  getUnFavouriteCollection(
    @Req() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user.id;
    const pageNumber = page ? parseInt(page, 10) || 1 : 1;
    const limitNumber = limit ? parseInt(limit, 10) || 5 : 5;
    return this.coursesService.getUnFavouriteCollection(
      userId,
      pageNumber,
      limitNumber,
    );
  }

  @Get('joined-classes')
  getJoinedClasses(@Req() req) {
    const userId = req.user.id;
    return this.coursesService.getJoinedCourseClasses(userId);
  }

  @Get('joined/latest')
  getLatestJoinedCourse(@Req() req) {
    const userId = req.user.id;
    return this.coursesService.getLatestJoinedCourse(userId);
  }

  @Get(':id')
  getCollectionById(@Param('id') id: string) {
    return this.coursesService.findOne(id);
  }

  @Post(':id/add-classes')
  addClassInCollection(
    @Param('id') id: string,
    @Body() addClassDto: AddClassToCollectionDto,
  ) {
    return this.coursesService.addClassInCollection(id, addClassDto);
  }

  @Patch(':id')
  @Roles('admin')
  updateCollection(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
  ) {
    return this.coursesService.update(id, updateCourseDto);
  }

  @Delete(':id')
  @Roles('admin')
  deleteCollection(@Param('id') id: string) {
    return this.coursesService.remove(id);
  }

  @Post(':id/toggle-favorite')
  toggleFavoriteCourse(@Param('id') id: string, @Req() req) {
    const userId = req.user.id;
    return this.coursesService.toggleFavoriteCourse(id, userId);
  }

  @Post(':id/join')
  joinCourse(@Param('id') id: string, @Req() req) {
    const userId = req.user.id;
    return this.coursesService.joinCourse(id, userId);
  }
}
