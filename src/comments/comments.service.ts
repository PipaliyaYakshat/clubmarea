import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import { Comment, CommentDocument } from './entities/comment.entity';
import { Clase, ClaseDocument } from '../clases/entities/clase.entity';
import { Post, PostDocument } from '../posts/entities/post.entity';
import { User, UserDocument } from '../users/entities/user.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CreateReplyDto } from './dto/create-reply.dto';
import { NotificationService } from '../notification/notification.service';
import { NotificationType } from '../notification/entities/notification.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectModel(Comment.name)
    private readonly commentModel: Model<CommentDocument>,
    @InjectModel(Clase.name)
    private readonly claseModel: Model<ClaseDocument>,
    @InjectModel(Post.name)
    private readonly postModel: Model<PostDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly notificationService: NotificationService,
  ) {}

  private async validateClase(claseId: string) {
    if (!isValidObjectId(claseId)) {
      throw new BadRequestException('Invalid class ID.');
    }

    const claseExists = await this.claseModel.exists({
      _id: claseId,
      isDeleted: false,
    });

    if (!claseExists) {
      throw new NotFoundException('Class not found.');
    }
  }

  private async validateUser(userId: string) {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID.');
    }

    const userExists = await this.userModel.exists({
      _id: userId,
      isDeleted: false,
    });

    if (!userExists) {
      throw new NotFoundException('User not found.');
    }
  }

  private async validatePost(postId: string) {
    if (!isValidObjectId(postId)) {
      throw new BadRequestException('Invalid post ID.');
    }

    const postExists = await this.postModel.exists({
      _id: postId,
      isDeleted: false,
    });

    if (!postExists) {
      throw new NotFoundException('Post not found.');
    }
  }

  private async updatePostOwnerCommentStats(postId: string | Types.ObjectId) {
    try {
      const post = await this.postModel
        .findOne({ _id: postId, isDeleted: false })
        .select('createdBy')
        .lean();

      if (!post?.createdBy) {
        return;
      }

      const ownerId =
        typeof post.createdBy === 'string'
          ? new Types.ObjectId(post.createdBy)
          : post.createdBy;

      const ownerIdAsString = ownerId.toString();
      const postIds = await this.postModel.distinct('_id', {
        createdBy: { $in: [ownerId, ownerIdAsString] },
        isDeleted: false,
      });

      const totalComments = postIds.length
        ? await this.commentModel.countDocuments({
            post: { $in: postIds },
            isDeleted: false,
          })
        : 0;

      await this.userModel
        .findByIdAndUpdate(ownerId, { totalComment: totalComments })
        .exec();
    } catch (error) {
      console.error('Failed to update user total comments:', error);
    }
  }

  async create(createCommentDto: CreateCommentDto, userId: string) {
    try {
      await this.validateUser(userId);

      const { claseId, postId, content } = createCommentDto;

      if ((!claseId && !postId) || (claseId && postId)) {
        throw new BadRequestException(
          'Provide either claseId or postId to target your comment.',
        );
      }

      const commentPayload: Partial<Comment> & {
        author: Types.ObjectId;
        content: string;
      } = {
        author: new Types.ObjectId(userId),
        content,
      };

      if (claseId) {
        await this.validateClase(claseId);
        commentPayload.clase = new Types.ObjectId(claseId);
      } else if (postId) {
        await this.validatePost(postId);
        commentPayload.post = new Types.ObjectId(postId);
      }

      const newComment = await this.commentModel.create({
        ...commentPayload,
      });

      const populatedComment = await newComment.populate([
        { path: 'author', select: 'firstName profileImage role' },
      ]);

      if (postId) {
        try {
          const post = await this.postModel.findById(postId).lean();
          const user = await this.userModel.findById(userId).lean();

          if (post && post.createdBy) {
            const receiverId =
              typeof post.createdBy === 'string'
                ? post.createdBy
                : post.createdBy.toString();

            if (receiverId && receiverId !== userId) {
              await this.userModel.findByIdAndUpdate(receiverId, {
                $inc: { points: 5, totalPoint: 5 },
              });

              if (user) {
                const userDisplayName = user.firstName ?? 'Someone';
                await this.notificationService.sendSingleNotification({
                  receiverId,
                  senderId: userId,
                  title: 'New Comment',
                  body: `${userDisplayName} commented on your post`,
                  type: NotificationType.COMMENT,
                  contextId: postId,
                });
              }
            }
          }
        } catch (error) {
          console.error('Failed to send notification for comment:', error);
        }

        await this.updatePostOwnerCommentStats(postId);
      }

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Comment added successfully.',
        data: populatedComment,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async reply(
    commentId: string,
    createReplyDto: CreateReplyDto,
    userId: string,
  ) {
    try {
      if (!isValidObjectId(commentId)) {
        throw new BadRequestException('Invalid comment ID.');
      }

      await this.validateUser(userId);

      const parentComment = await this.commentModel
        .findOne({ _id: commentId, isDeleted: false })
        .lean();

      if (!parentComment) {
        throw new NotFoundException('Parent comment not found.');
      }

      const newReply = await this.commentModel.create({
        clase: parentComment.clase,
        post: parentComment.post,
        author: new Types.ObjectId(userId),
        content: createReplyDto.content,
        parentComment: parentComment._id,
      });

      const populatedReply = await newReply.populate([
        { path: 'author', select: 'firstName profileImage role' },
      ]);

      try {
        const user = await this.userModel.findById(userId).lean();
        const receiverId = parentComment.author
          ? parentComment.author.toString
            ? parentComment.author.toString()
            : String(parentComment.author)
          : null;
        const userDisplayName = user?.firstName ?? 'Someone';

        if (receiverId && receiverId !== userId) {
          await this.notificationService.sendSingleNotification({
            receiverId,
            senderId: userId,
            title: 'New Reply',
            body: `${userDisplayName} replied to your comment`,
            type: NotificationType.COMMENT_REPLY,
            contextId: commentId,
          });
        }
      } catch (error) {
        console.error('Failed to send notification for comment reply:', error);
      }

      if (parentComment.post) {
        const parentPostId =
          typeof parentComment.post === 'string'
            ? parentComment.post
            : parentComment.post.toString();
        await this.updatePostOwnerCommentStats(parentPostId);
      }

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Reply added successfully.',
        data: populatedReply,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async toggleLike(commentId: string, userId: string) {
    try {
      if (!isValidObjectId(commentId)) {
        throw new BadRequestException('Invalid comment ID.');
      }

      await this.validateUser(userId);

      const comment = await this.commentModel.findOne({
        _id: commentId,
        isDeleted: false,
      });

      if (!comment) {
        throw new NotFoundException('Comment not found.');
      }

      const userObjectId = new Types.ObjectId(userId);
      const alreadyLiked = comment.likes.some((like) =>
        like.equals(userObjectId),
      );

      if (alreadyLiked) {
        comment.likes = comment.likes.filter(
          (like) => !like.equals(userObjectId),
        );
      } else {
        comment.likes.push(userObjectId);
      }

      await comment.save();

      try {
        const user = await this.userModel.findById(userId).lean();
        const receiverId = comment.author
          ? comment.author.toString
            ? comment.author.toString()
            : String(comment.author)
          : null;
        const userDisplayName = user?.firstName ?? 'Someone';

        if (receiverId && receiverId !== userId) {
          if (!alreadyLiked) {
            await this.notificationService.sendSingleNotification({
              receiverId,
              senderId: userId,
              title: 'New Like',
              body: `${userDisplayName} liked your comment`,
              type: NotificationType.COMMENT_LIKE,
              contextId: commentId,
            });
          } else {
            await this.notificationService.sendSingleNotification({
              receiverId,
              senderId: userId,
              title: 'Like Removed',
              body: `${userDisplayName} removed their like from your comment`,
              type: NotificationType.COMMENT_UNLIKE,
              contextId: commentId,
            });
          }
        }
      } catch (error) {
        console.error('Failed to send notification for comment like:', error);
      }

      return {
        statusCode: HttpStatus.OK,
        message: alreadyLiked
          ? 'Like removed successfully.'
          : 'Like added successfully.',
        data: {
          commentId,
          likesCount: comment.likes.length,
          isLikedByCurrentUser: !alreadyLiked,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getCommentsForClase(claseId: string, userId?: string) {
    try {
      await this.validateClase(claseId);

      const claseObjectId = new Types.ObjectId(claseId);

      const comments = await this.commentModel
        .find({ clase: claseObjectId, isDeleted: false })
        .sort({ createdAt: -1 })
        .populate({ path: 'author', select: 'firstName profileImage role' })
        .lean();
      const commentsMap = new Map<string, any>();
      const rootComments: any[] = [];
      const currentUserId = userId ? userId.toString() : undefined;

      comments.forEach((comment) => {
        const enhancedComment = {
          ...comment,
          id: comment._id.toString(),
          likesCount: comment.likes?.length ?? 0,
          isLikedByCurrentUser: currentUserId
            ? (comment.likes?.some(
                (like) => like.toString() === currentUserId,
              ) ?? false)
            : false,
          replies: [],
        };
        commentsMap.set(enhancedComment.id, enhancedComment);
      });

      commentsMap.forEach((comment) => {
        if (comment.parentComment) {
          const parent = commentsMap.get(comment.parentComment.toString());
          if (parent) {
            parent.replies.push(comment);
          }
        } else {
          rootComments.push(comment);
        }
      });

      return {
        statusCode: HttpStatus.OK,
        message: 'Comments fetched successfully.',
        data: rootComments,
        totalComments: rootComments.length,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getCommentsForPost(postId: string, userId?: string) {
    try {
      await this.validatePost(postId);

      const postObjectId = new Types.ObjectId(postId);

      const comments = await this.commentModel
        .find({ post: postObjectId, isDeleted: false })
        .sort({ createdAt: -1 })
        .populate({ path: 'author', select: 'firstName profileImage role' })
        .lean();

      const commentsMap = new Map<string, any>();
      const rootComments: any[] = [];
      const currentUserId = userId ? userId.toString() : undefined;

      comments.forEach((comment) => {
        const enhancedComment = {
          ...comment,
          id: comment._id.toString(),
          likesCount: comment.likes?.length ?? 0,
          isLikedByCurrentUser: currentUserId
            ? (comment.likes?.some(
                (like) => like.toString() === currentUserId,
              ) ?? false)
            : false,
          replies: [],
        };
        commentsMap.set(enhancedComment.id, enhancedComment);
      });

      commentsMap.forEach((comment) => {
        if (comment.parentComment) {
          const parent = commentsMap.get(comment.parentComment.toString());
          if (parent) {
            parent.replies.push(comment);
          }
        } else {
          rootComments.push(comment);
        }
      });

      return {
        statusCode: HttpStatus.OK,
        message: 'Comments fetched successfully.',
        data: rootComments,
        totalComments: rootComments.length,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
