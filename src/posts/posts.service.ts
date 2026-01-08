import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Post, PostDocument } from './entities/post.entity';
import { User, UserDocument } from '../users/entities/user.entity';
import { Model, isValidObjectId, Types, FilterQuery } from 'mongoose';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { NotificationService } from '../notification/notification.service';
import { NotificationType } from '../notification/entities/notification.entity';

@Injectable()
export class PostsService {
  constructor(
    @InjectModel(Post.name) private readonly postModel: Model<PostDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly notificationService: NotificationService,
  ) {}

  async create(
    createPostDto: CreatePostDto,
    postImage: Express.Multer.File,
    userId: string,
  ) {
    try {
      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID');
      }

      if (!postImage) {
        throw new BadRequestException('Post image is required');
      }

      if (!createPostDto.description) {
        throw new BadRequestException('Description is required');
      }

      const user = await this.userModel.findById(userId);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      const imagePath = `/clubmarea/posts/${postImage.filename}`;

      const post = new this.postModel({
        postImage: imagePath,
        description: createPostDto.description,
        createdBy: userId,
      });

      const savedPost = await post.save();

      user.points = (user.points || 0) + 5;
      user.totalPost = (user.totalPost || 0) + 1;
      user.totalPoint = (user.totalPoint || 0) + 5;
      await user.save();

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Post created successfully',
        data: savedPost,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findAll() {
    return await this.postModel
      .find({ isDeleted: false })
      .populate('createdBy', 'firstName email')
      .populate('likes', 'firstName email')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findMine(
    userId: string,
    order: 'asc' | 'desc' = 'desc',
    page = 1,
    limit = 10,
    search?: string | null,
  ) {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const sortOrder = order === 'asc' ? 1 : -1;
    const filter: FilterQuery<PostDocument> = {
      isDeleted: false,
      createdBy: userId,
    };

    if (search) {
      filter.description = { $regex: search, $options: 'i' };
    }

    const skip = (page - 1) * limit;

    const [posts, totalItems] = await Promise.all([
      this.postModel
        .find(filter)
        .populate('createdBy', 'firstName email')
        .populate('likes', 'firstName email')
        .sort({ createdAt: sortOrder })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.postModel.countDocuments(filter),
    ]);

    return {
      statusCode: HttpStatus.OK,
      message: 'Posts retrieved successfully',
      data: posts,
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit) || 0,
        sortOrder: order,
        search: search || null,
      },
    };
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid post ID');
    }

    const post = await this.postModel
      .findOne({ _id: id, isDeleted: false })
      .populate('createdBy', 'firstName email')
      .populate('likes', 'firstName email')
      .exec();

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    return post;
  }

  async update(
    id: string,
    updatePostDto: UpdatePostDto,
    postImage?: Express.Multer.File,
  ) {
    try {
      if (!isValidObjectId(id)) {
        throw new BadRequestException('Invalid post ID');
      }

      const updateData: any = {};

      if (postImage) {
        updateData.postImage = `/clubmarea/posts/${postImage.filename}`;
      }

      if (updatePostDto.description) {
        updateData.description = updatePostDto.description;
      }

      if (Object.keys(updateData).length === 0) {
        throw new BadRequestException('No fields to update');
      }

      const post = await this.postModel
        .findOneAndUpdate(
          { _id: id, isDeleted: false },
          { $set: updateData },
          { new: true },
        )
        .populate('createdBy', 'firstName email')
        .exec();

      if (!post) {
        throw new NotFoundException('Post not found');
      }

      return {
        statusCode: HttpStatus.OK,
        message: 'Post updated successfully',
        data: post,
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async remove(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid post ID');
    }

    const post = await this.postModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: { isDeleted: true } },
        { new: true },
      )
      .exec();

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    return { message: 'Post deleted successfully' };
  }

  async toggleLike(postId: string, userId: string) {
    try {
      if (!isValidObjectId(postId)) {
        throw new BadRequestException('Invalid post ID');
      }

      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID');
      }

      const post = await this.postModel.findOne({
        _id: postId,
        isDeleted: false,
      });

      if (!post) {
        throw new NotFoundException('Post not found');
      }

      const user = await this.userModel.findById(userId);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      const userObjectId = new Types.ObjectId(userId);
      const alreadyLiked = post.likes.some((like) => like.equals(userObjectId));

      if (alreadyLiked) {
        post.likes = post.likes.filter((like) => !like.equals(userObjectId));
      } else {
        post.likes.push(userObjectId);
      }

      await post.save();

      const receiverId = post.createdBy?.toString?.() ?? post.createdBy;
      if (receiverId && receiverId !== userId) {
        const userDisplayName = user.firstName ?? 'Someone';
        if (!alreadyLiked) {
          await this.notificationService.sendSingleNotification({
            receiverId,
            senderId: userId,
            title: 'New Like',
            body: `${userDisplayName} liked your post`,
            type: NotificationType.LIKE,
            contextId: postId,
          });
        } else {
          await this.notificationService.sendSingleNotification({
            receiverId,
            senderId: userId,
            title: 'Like Removed',
            body: `${userDisplayName} removed their like from your post`,
            type: NotificationType.UNLIKE,
            contextId: postId,
          });
        }
      }

      return {
        statusCode: HttpStatus.OK,
        message: alreadyLiked
          ? 'Like removed successfully'
          : 'Like added successfully',
        data: {
          postId,
          likesCount: post.likes.length,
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

  async getLikesCount(postId: string) {
    try {
      if (!isValidObjectId(postId)) {
        throw new BadRequestException('Invalid post ID');
      }

      const post = await this.postModel
        .findOne({ _id: postId, isDeleted: false })
        .populate('likes', 'firstName email')
        .select('likes')
        .exec();

      if (!post) {
        throw new NotFoundException('Post not found');
      }

      return {
        statusCode: HttpStatus.OK,
        message: 'Likes count retrieved successfully',
        data: {
          postId,
          likesCount: post.likes.length,
          likes: post.likes,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
