import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from '../users/entities/user.entity';
import { Model } from 'mongoose';

@Injectable()
export class LeaderboardService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async getLeaderboard7Days() {
    try {
      const today = new Date();
      today.setHours(23, 59, 59, 999);

      const sevenDaysAgo = new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000);
      sevenDaysAgo.setHours(0, 0, 0, 0);

      const users = await this.userModel
        .find({
          isDeleted: false,
          updatedAt: { $gte: sevenDaysAgo, $lte: today },
        })
        .select('firstName email profileImage totalPoint level updatedAt')
        .sort({ totalPoint: -1 })
        .exec();

      const leaderboard = users.map((user, index) => ({
        rank: index + 1,
        userId: user._id,
        firstName: user.firstName,
        email: user.email,
        profileImage: user.profileImage,
        totalPoint: user.totalPoint || 0,
        level: user.level || 1,
        updatedAt: user.updatedAt,
      }));

      return {
        statusCode: HttpStatus.OK,
        message: '7 days leaderboard fetched successfully.',
        data: {
          period: '7days',
          startDate: sevenDaysAgo.toISOString(),
          endDate: today.toISOString(),
          leaderboard,
        },
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async getLeaderboard30Days() {
    try {
      const today = new Date();
      today.setHours(23, 59, 59, 999);

      const thirtyDaysAgo = new Date(
        today.getTime() - 29 * 24 * 60 * 60 * 1000,
      );
      thirtyDaysAgo.setHours(0, 0, 0, 0);

      const users = await this.userModel
        .find({
          isDeleted: false,
          updatedAt: { $gte: thirtyDaysAgo, $lte: today },
        })
        .select('firstName email profileImage totalPoint level updatedAt')
        .sort({ totalPoint: -1 })
        .exec();

      const leaderboard = users.map((user, index) => ({
        rank: index + 1,
        userId: user._id,
        firstName: user.firstName,
        email: user.email,
        profileImage: user.profileImage,
        totalPoint: user.totalPoint || 0,
        level: user.level || 1,
        updatedAt: user.updatedAt,
      }));

      return {
        statusCode: HttpStatus.OK,
        message: '30 days leaderboard fetched successfully.',
        data: {
          period: '30days',
          startDate: thirtyDaysAgo.toISOString(),
          endDate: today.toISOString(),
          leaderboard,
        },
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async getLeaderboardAllTime() {
    try {
      const users = await this.userModel
        .find({ isDeleted: false })
        .select('firstName email profileImage totalPoint level updatedAt')
        .sort({ totalPoint: -1 })
        .exec();

      const leaderboard = users.map((user, index) => ({
        rank: index + 1,
        userId: user._id,
        firstName: user.firstName,
        email: user.email,
        profileImage: user.profileImage,
        totalPoint: user.totalPoint || 0,
        level: user.level || 1,
        updatedAt: user.updatedAt,
      }));

      return {
        statusCode: HttpStatus.OK,
        message: 'All-time leaderboard fetched successfully.',
        data: {
          period: 'alltime',
          leaderboard,
        },
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
