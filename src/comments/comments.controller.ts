import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CreateReplyDto } from './dto/create-reply.dto';
import { JwtAuthGuard } from '../auth/lib/jwt-auth.guard';
import { RolesGuard } from '../auth/lib/roles.guard';

@ApiTags('Comments Controller')
@Controller('comments')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  async createComment(@Body() createCommentDto: CreateCommentDto, @Req() req) {
    const userId = req.user.id;
    return await this.commentsService.create(createCommentDto, userId);
  }

  @Post(':commentId/replies')
  async replyToComment(
    @Param('commentId') commentId: string,
    @Body() createReplyDto: CreateReplyDto,
    @Req() req,
  ) {
    const userId = req.user.id;
    return await this.commentsService.reply(commentId, createReplyDto, userId);
  }

  @Post(':commentId/toggle-like')
  async toggleLike(@Param('commentId') commentId: string, @Req() req) {
    const userId = req.user.id;
    return await this.commentsService.toggleLike(commentId, userId);
  }

  @Get('clase/:claseId')
  async getCommentsForClase(@Param('claseId') claseId: string, @Req() req) {
    const userId = req.user?.id;
    return await this.commentsService.getCommentsForClase(claseId, userId);
  }

  @Get('post/:postId')
  async getCommentsForPost(@Param('postId') postId: string, @Req() req) {
    const userId = req.user?.id;
    return await this.commentsService.getCommentsForPost(postId, userId);
  }
}
