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
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/lib/jwt-auth.guard';
import { RolesGuard } from 'src/auth/lib/roles.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerPostImageOptions } from '../common/multer.service';

@ApiTags('Posts Controller')
@Controller('posts')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('postImage', multerPostImageOptions))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: CreatePostDto })
  async create(
    @Body() createPostDto: CreatePostDto,
    @UploadedFile() postImage: Express.Multer.File,
    @Req() req,
  ) {
    const userId = req.user.id;
    return await this.postsService.create(
      createPostDto,
      postImage,
      userId,
    );
  }

  @Get()
  findAll() {
    return this.postsService.findAll();
  }

  @Get('me')
  @ApiQuery({
    name: 'order',
    required: false,
    enum: ['asc', 'desc'],
    description:
      'Sort direction by created date. asc = oldest first, desc = newest first (default desc)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (starts from 1, default 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of items per page (default 10)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Filter by description (case-insensitive substring match)',
  })
  findMine(
    @Req() req,
    @Query('order') order?: 'asc' | 'desc',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const userId = req.user.id;
    const normalizedOrder = order?.toLowerCase() === 'asc' ? 'asc' : 'desc';
    const parsedPage = Math.max(parseInt(page || '1', 10) || 1, 1);
    const parsedLimit = Math.max(parseInt(limit || '10', 10) || 10, 1);

    return this.postsService.findMine(
      userId,
      normalizedOrder,
      parsedPage,
      parsedLimit,
      search?.trim(),
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.postsService.findOne(id);
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('postImage', multerPostImageOptions))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UpdatePostDto })
  async update(
    @Param('id') id: string,
    @Body() updatePostDto: UpdatePostDto,
    @UploadedFile() postImage?: Express.Multer.File,
  ) {
    return await this.postsService.update(id, updatePostDto, postImage);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.postsService.remove(id);
  }

  @Post(':id/toggle-like')
  async toggleLike(@Param('id') id: string, @Req() req) {
    const userId = req.user.id;
    return await this.postsService.toggleLike(id, userId);
  }

  @Get(':id/likes')
  async getLikesCount(@Param('id') id: string) {
    return await this.postsService.getLikesCount(id);
  }
}
