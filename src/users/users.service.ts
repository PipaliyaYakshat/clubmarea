import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument, UserStatus } from './entities/user.entity';
import { Model, isValidObjectId } from 'mongoose';
import type { UpdateUserDto } from './dto/update-user.dto';
import * as fs from 'fs';
import { UploadProgressImagesDto } from './dto/progressImage.dto';
import { ActiveTimeDto } from './dto/active-time.dto';
import { AddWeightDto } from './dto/add-weight.dto';
import {
  SubscriptionPlan,
  SubscriptionPlanDocument,
  SubscriptionType,
} from 'src/subscription/entities/subscription-plan.entity';
import { BuyPlanDto } from './dto/buy-plan.dto';
@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(SubscriptionPlan.name)
    private readonly subscriptionPlanModel: Model<SubscriptionPlanDocument>,
  ) {}

  async findAll(query: { page?: number; limit?: number } = {}) {
    try {
      const page = query.page || 1;
      const limit = query.limit || 10;
      const skip = (page - 1) * limit;

      const filterQuery = { isDeleted: false };

      const total = await this.userModel.countDocuments(filterQuery).exec();

      const users = await this.userModel
        .find(filterQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec();

      const totalPages = Math.ceil(total / limit);

      return {
        statusCode: HttpStatus.OK,
        message: 'Users received successfully.',
        data: users.map((u) => this.sanitizeUser(u)),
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

  async findOne(userId: string) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      return {
        statusCode: HttpStatus.OK,
        message: 'User information received successfully.',
        data: this.sanitizeUser(user),
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async updateUser(
    userId: string,
    updateUserDto: UpdateUserDto,
    profileImage?: Express.Multer.File,
  ) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      if (updateUserDto.firstName) user.firstName = updateUserDto.firstName;
      if (updateUserDto.phoneNo) {
        const existingUserByPhone = await this.userModel.findOne({
          phoneNo: updateUserDto.phoneNo,
          _id: { $ne: userId },
        });

        if (existingUserByPhone) {
          throw new BadRequestException(
            'This phone number is already registered.',
          );
        }

        user.phoneNo = updateUserDto.phoneNo;
      }
      if (updateUserDto.countryCode)
        user.countryCode = updateUserDto.countryCode;

      if (profileImage) {
        user.profileImage = `/clubmarea/profile/${profileImage.filename}`;
      }

      const updatedUser = await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'User updated successfully.',
        data: this.sanitizeUser(updatedUser),
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async remove(id: string) {
    try {
      if (!isValidObjectId(id)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const user = await this.userModel.findByIdAndUpdate(
        id,
        { isDeleted: true, status: UserStatus.INACTIVE },
        { new: true },
      );

      if (!user) throw new NotFoundException('User not found.');

      return {
        statusCode: HttpStatus.OK,
        message: 'User soft deleted successfully.',
        data: this.sanitizeUser(user),
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async logout(userId: string) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      user.fcmToken = null;
      user.status = UserStatus.INACTIVE;

      const updatedUser = await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'User logged out successfully.',
        data: this.sanitizeUser(updatedUser),
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async addProgressImage(
    userId: string,
    uploadProgressImagesDto: UploadProgressImagesDto,
    files: Express.Multer.File[],
  ) {
    try {
      if (!files || files.length === 0) {
        throw new BadRequestException('At least one image is required.');
      }

      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      for (const file of files) {
        user.progressImage.push(`/clubmarea/progressImage/${file.filename}`);
      }

      await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'Progress images uploaded successfully.',
        data: { progressImage: user.progressImage },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getProgressImage(userId: string) {
    const user = this.assertActiveUser(
      await this.userModel.findById(userId).exec(),
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Progress images fetched successfully.',
      data: { progressImage: user.progressImage },
    };
  }

  async getSingleProgressImage(userId: string, imagePath: string) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      const found = user.progressImage.find((img) => img.includes(imagePath));

      if (!found) throw new NotFoundException('Image not found.');

      return {
        statusCode: HttpStatus.OK,
        message: 'Single progress image fetched successfully.',
        data: { image: found },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async deleteProgressImage(userId: string, imagePath: string) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      const found = user.progressImage.find((img) => img.includes(imagePath));
      if (!found) throw new BadRequestException('Image not found.');
      const fullPath = found.startsWith('/clubmarea/')
        ? `/var/www/html${found}`
        : found;

      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

      user.progressImage = user.progressImage.filter((img) => img !== found);
      await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'Progress image deleted successfully.',
        data: { progressImage: user.progressImage },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async activeUserTime(userId: string, userTimeDto: ActiveTimeDto) {
    try {
      if (!isValidObjectId(userId)) {
        throw new BadRequestException('Invalid user ID.');
      }

      const rawValue = userTimeDto?.activeTime ?? undefined;

      if (rawValue === undefined || rawValue === null) {
        throw new BadRequestException('activeTime is required.');
      }

      const incrementValue = Number(rawValue);
      if (Number.isNaN(incrementValue)) {
        throw new BadRequestException('activeTime must be a valid number.');
      }

      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      const updated = await this.userModel
        .findByIdAndUpdate(
          userId,
          [
            {
              $set: {
                activeTime: {
                  $add: [{ $ifNull: ['$activeTime', 0] }, incrementValue],
                },
              },
            },
          ],
          { new: true },
        )
        .exec();

      if (!updated) throw new NotFoundException('User not found.');

      return {
        statusCode: HttpStatus.OK,
        message: 'User active time updated successfully.',
        data: { activeTime: updated.activeTime },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;

      throw new HttpException(
        'Something went wrong, please try again.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async addWeight(userId: string, addWeightDto: AddWeightDto) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      const isFirstWeightEntry = user.weightStartLbs === null;

      if (isFirstWeightEntry) {
        user.weightStartLbs = addWeightDto.weightLbs;
        user.weightStartDate = addWeightDto.todayDate;
      }

      user.weightLbs = addWeightDto.weightLbs;
      user.todayDate = addWeightDto.todayDate;

      if (!user.weightHistory) {
        user.weightHistory = [];
      }

      const inputDate = new Date(addWeightDto.todayDate);
      const weightDate = new Date(
        Date.UTC(
          inputDate.getUTCFullYear(),
          inputDate.getUTCMonth(),
          inputDate.getUTCDate(),
        ),
      );

      const existingIndex = (user.weightHistory || []).findIndex((entry) => {
        if (!entry || !entry.date) return false;
        const entryDate = new Date(entry.date);
        const normalizedEntryDate = new Date(
          Date.UTC(
            entryDate.getUTCFullYear(),
            entryDate.getUTCMonth(),
            entryDate.getUTCDate(),
          ),
        );
        return normalizedEntryDate.getTime() === weightDate.getTime();
      });

      if (existingIndex >= 0) {
        user.weightHistory[existingIndex].weightLbs = addWeightDto.weightLbs;
      } else {
        user.weightHistory.push({
          weightLbs: addWeightDto.weightLbs,
          date: weightDate,
        });
        user.weightHistory.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        );
      }

      await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: isFirstWeightEntry
          ? 'Start weight recorded successfully.'
          : 'Current weight updated successfully.',
        data: this.buildWeightResponse(user),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;

      throw new HttpException(
        'Something went wrong, please try again.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getWeightData(userId: string) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      const normalizeDate = (date: Date | string): Date => {
        const d = new Date(date);
        return new Date(
          Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
        );
      };

      const now = new Date();
      const today = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
      );

      const weekEnd = new Date(today);
      const weekStart = new Date(today);
      weekStart.setUTCDate(today.getUTCDate() - 6);

      if (!user.weightHistory || user.weightHistory.length === 0) {
        if (user.weightLbs !== null && user.todayDate) {
          user.weightHistory = [
            {
              weightLbs: user.weightLbs,
              date: normalizeDate(user.todayDate),
            },
          ];
        }
      }

      const weekData = (user.weightHistory || []).filter((entry) => {
        if (!entry || !entry.date) return false;
        const entryDate = normalizeDate(entry.date);
        const startDate = normalizeDate(weekStart);
        const endDate = normalizeDate(weekEnd);
        return entryDate >= startDate && entryDate <= endDate;
      });

      weekData.sort(
        (a, b) =>
          normalizeDate(a.date).getTime() - normalizeDate(b.date).getTime(),
      );

      const dailyEntries: Array<{
        date: string;
        weightLbs: number | null;
        hasEntry: boolean;
      }> = [];
      const normalizedStart = normalizeDate(weekStart);

      for (let i = 0; i < 7; i++) {
        const dayDate = new Date(normalizedStart);
        dayDate.setUTCDate(normalizedStart.getUTCDate() + i);

        const entry = weekData.find((e) => {
          const eDate = normalizeDate(e.date);
          return eDate.getTime() === dayDate.getTime();
        });

        dailyEntries.push({
          date: dayDate.toISOString(),
          weightLbs: entry ? entry.weightLbs : null,
          hasEntry: !!entry,
        });
      }

      return {
        statusCode: HttpStatus.OK,
        data: {
          ...this.buildWeightResponse(user),
          weeklyData: {
            weekStart: weekStart.toISOString(),
            weekEnd: weekEnd.toISOString(),
            dailyEntries,
          },
        },
        message: 'User weight data fetched successfully.',
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async upgradeLevel(userId: string) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      const currentLevel = user.level;
      const newLevel = this.calculateLevelUpgrade(user);

      if (newLevel === currentLevel) {
        return {
          statusCode: HttpStatus.OK,
          message: 'User does not meet the upgrade criteria.',
          data: { level: currentLevel },
        };
      }

      user.level = newLevel;
      await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: `User level upgraded to ${user.level}.`,
        data: { level: user.level },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async buySubscriptionPlan(userId: string, buyPlanDto: BuyPlanDto) {
    try {
      const { subscriptionPlanId, cardNumber } = buyPlanDto;

      if (!isValidObjectId(subscriptionPlanId)) {
        throw new BadRequestException('Invalid subscription plan ID.');
      }

      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      const plan = await this.subscriptionPlanModel
        .findOne({ _id: subscriptionPlanId, isDeleted: false })
        .exec();

      if (!plan) {
        throw new NotFoundException('Subscription plan not found.');
      }

      const hasActivePlan =
        !!user.purchasePlanId &&
        !!user.expirePlanDate &&
        user.expirePlanDate.getTime() > Date.now();

      if (hasActivePlan) {
        throw new BadRequestException(
          'You already have an active plan. Please wait until it expires.',
        );
      }

      const startDate = new Date();
      const expireDate = this.calculatePlanExpiryDate(
        startDate,
        plan.subscriptionType,
      );

      user.isPayment = true;
      user.purchasePlanType = plan.subscriptionType;
      user.purchasePlanId = plan._id as any;
      user.startPlanDate = startDate;
      user.expirePlanDate = expireDate;
      user.cardNumber = cardNumber;

      await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'Subscription plan purchased successfully.',
        data: {
          plan: {
            id: plan._id,
            name: plan.name,
            subscriptionType: plan.subscriptionType,
            amount: plan.amount,
            currency: plan.currency,
          },
          startPlanDate: startDate,
          expirePlanDate: expireDate,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getMyPlan(userId: string) {
    try {
      const user = this.assertActiveUser(
        await this.userModel
          .findById(userId)
          .populate({
            path: 'purchasePlanId',
            select: 'name subscriptionType amount currency',
          })
          .exec(),
      );

      if (!user.purchasePlanId) {
        return {
          statusCode: HttpStatus.OK,
          message: 'No subscription plan found for this user.',
          data: null,
        };
      }

      const plan =
        user.purchasePlanId as unknown as SubscriptionPlanDocument | null;

      const isExpired = !!(
        user.expirePlanDate && user.expirePlanDate.getTime() < Date.now()
      );

      return {
        statusCode: HttpStatus.OK,
        message: 'Subscription plan fetched successfully.',
        data: {
          plan: plan
            ? {
                id: plan._id,
                name: plan.name,
                subscriptionType: plan.subscriptionType,
                amount: plan.amount,
                currency: plan.currency,
              }
            : null,
          startPlanDate: user.startPlanDate,
          expirePlanDate: user.expirePlanDate,
          isExpired,
          cardNumber: user.cardNumber,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private calculatePlanExpiryDate(
    startDate: Date,
    subscriptionType: SubscriptionType,
  ) {
    const expiryDate = new Date(startDate);

    switch (subscriptionType) {
      case SubscriptionType.THREE_MONTH:
        expiryDate.setMonth(expiryDate.getMonth() + 3);
        break;
      case SubscriptionType.SIX_MONTH:
        expiryDate.setMonth(expiryDate.getMonth() + 6);
        break;
      case SubscriptionType.ONE_YEAR:
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        break;
      case SubscriptionType.MONTH:
      default:
        expiryDate.setMonth(expiryDate.getMonth() + 1);
        break;
    }

    return expiryDate;
  }

  private buildWeightResponse(user: UserDocument) {
    let differenceLbs: number | null = null;
    if (user.weightStartLbs !== null && user.weightLbs !== null) {
      differenceLbs = Number((user.weightStartLbs - user.weightLbs).toFixed(2));
    }

    return {
      startWeightLbs: user.weightStartLbs,
      startDate: user.weightStartDate,
      actualWeightLbs: user.weightLbs,
      actualDate: user.todayDate,
      differenceLbs,
    };
  }

  private sanitizeUser(user: UserDocument) {
    const {
      password,
      otp,
      otpSendDate,
      verifyOtp,
      forgotPassword,
      cardNumber,
      __v,
      ...rest
    } = user.toObject();
    return rest;
  }

  private assertActiveUser(user: UserDocument | null) {
    if (!user) throw new NotFoundException('User not found.');
    if (user.isDeleted) throw new UnauthorizedException('Account deleted.');
    if (user.status === UserStatus.INACTIVE)
      throw new UnauthorizedException('Account logged out.');

    return user;
  }

  async getUserRank(userId: string) {
    try {
      const user = this.assertActiveUser(
        await this.userModel.findById(userId).exec(),
      );

      const allUsers = await this.userModel
        .find({ isDeleted: false })
        .select('_id totalPoint')
        .sort({ totalPoint: -1 })
        .exec();

      const userRank = allUsers.findIndex(
        (u) => String(u._id) === String(userId),
      );

      if (userRank === -1) {
        throw new NotFoundException('User rank not found.');
      }

      const rank = userRank + 1;

      return {
        statusCode: HttpStatus.OK,
        message: 'User rank fetched successfully.',
        data: {
          rank,
          totalPoint: user.totalPoint || 0,
          level: user.level || 1,
          firstName: user.firstName,
          profileImage: user.profileImage,
          totalUsers: allUsers.length,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;

      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private calculateLevelUpgrade(user: UserDocument) {
    const currentLevel = user.level;

    if (currentLevel === 1 && user.totalPost >= 1 && user.totalComment >= 2) {
      return 2;
    }

    if (currentLevel !== 1 && user.totalPoint >= 10 && user.totalPoint <= 30) {
      return 3;
    }

    if (user.totalPoint >= 31 && user.totalPoint <= 50) {
      return 4;
    }

    if (user.totalPoint >= 51 && user.totalPoint <= 80) {
      return 5;
    }

    if (user.totalPoint >= 81 && user.totalPoint <= 120) {
      return 6;
    }

    return currentLevel;
  }
}
