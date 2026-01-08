import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { addMinutes } from 'date-fns';

import { MailService } from '../common/mail.service';
import { User, UserDocument, UserStatus } from 'src/users/entities/user.entity';

import type { CreateUserDto } from './dto/create-user.dto';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { VerifyOtpDto } from './dto/verify-otp.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import { LoginDto } from './dto/create-login.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly mailService: MailService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    try {
      const existingUserByEmail = await this.userModel.findOne({
        email: createUserDto.email,
      });

      if (existingUserByEmail) {
        throw new BadRequestException('This email is already registered.');
      }

      const existingUserByPhone = await this.userModel.findOne({
        phoneNo: createUserDto.phoneNo,
      });

      if (existingUserByPhone) {
        throw new BadRequestException(
          'This phone number is already registered.',
        );
      }

      const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
      const newUser = await this.userModel.create({
        ...createUserDto,
        password: hashedPassword,
      });
      const token = generateJwtToken(newUser);

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Registration successful!',
        data: { user: this.sanitizeUser(newUser), token },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  async login(loginDto: LoginDto) {
    try {
      const { email, password, fcmToken } = loginDto as any;

      const user = await this.userModel.findOne({ email });

      if (!user) throw new BadRequestException('User not found.');
      if (user.isDeleted)
        throw new UnauthorizedException('This account has been deleted.');

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) throw new BadRequestException('Password does not match.');

      const token = generateJwtToken(user);
      user.status = UserStatus.ACTIVE;
      if (fcmToken) {
        user.fcmToken = fcmToken;
      }

      const loginPoints = 2;
      user.points = (user.points || 0) + loginPoints;
      user.totalPoint = (user.totalPoint || 0) + loginPoints;

      await user.save();
      return {
        statusCode: HttpStatus.OK,
        message: 'Login successful!',
        data: { user: this.sanitizeUser(user), token },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    try {
      const user = await this.userModel.findOne({
        email: forgotPasswordDto.email,
      });

      if (!user) throw new NotFoundException('User not found.');
      if (user.isDeleted)
        throw new UnauthorizedException('This account has been deleted.');

      const otp = Math.floor(10000 + Math.random() * 90000);
      const otpExpires = OTP_FUNCTION.getOtpExpiryDate();

      user.otp = otp;
      user.otpSendDate = otpExpires;
      user.forgotPassword = true;
      user.verifyOtp = false;
      await user.save();

      this.mailService.sendOtpEmail(user.email, user.firstName, otp);

      return {
        statusCode: HttpStatus.OK,
        message: 'OTP has been sent to your email.',
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async resendOtp(resendOtpDto: ResendOtpDto) {
    try {
      const user = await this.userModel.findOne({ email: resendOtpDto.email });

      if (!user) throw new NotFoundException('User not found.');
      if (user.isDeleted)
        throw new UnauthorizedException('This account has been deleted.');

      if (!user.otp || !user.otpSendDate || !user.forgotPassword) {
        throw new BadRequestException(
          'No active password reset request found.',
        );
      }

      if (user.otpSendDate > new Date()) {
        const minutesLeft = Math.ceil(
          (user.otpSendDate.getTime() - new Date().getTime()) / 60000,
        );
        throw new BadRequestException(
          `OTP is still valid. Try again in ${minutesLeft} minute(s).`,
        );
      }

      const otp = Math.floor(10000 + Math.random() * 90000);
      const otpExpires = OTP_FUNCTION.getOtpExpiryDate();

      user.otp = otp;
      user.otpSendDate = otpExpires;
      user.verifyOtp = false;
      await user.save();

      this.mailService.sendOtpEmail(user.email, user.firstName, otp);

      return {
        statusCode: HttpStatus.OK,
        message: 'New OTP has been sent to your email.',
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async verifyOtp(verifyOtpDto: VerifyOtpDto) {
    try {
      const user = await this.userModel.findOne({ email: verifyOtpDto.email });

      if (!user) throw new NotFoundException('User not found.');
      if (user.isDeleted)
        throw new UnauthorizedException('This account has been deleted.');
      if (!user.forgotPassword) {
        throw new BadRequestException(
          'No active password reset request found.',
        );
      }

      if (!user.otpSendDate || user.otpSendDate <= new Date()) {
        throw new BadRequestException('OTP expired. Please request a new one.');
      }

      if (user.otp !== Number(verifyOtpDto.otp)) {
        throw new BadRequestException('Invalid OTP.');
      }

      user.verifyOtp = true;
      await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'OTP verified successfully.',
        data: { isValid: true },
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    try {
      if (resetPasswordDto.password !== resetPasswordDto.confirmPassword) {
        throw new BadRequestException('Passwords must match.');
      }

      const user = await this.userModel.findOne({
        email: resetPasswordDto.email,
      });

      if (!user)
        throw new BadRequestException('Invalid password reset request.');
      if (user.isDeleted)
        throw new UnauthorizedException('This account has been deleted.');
      if (!user.forgotPassword)
        throw new BadRequestException(
          'Please initiate the forgot password process first.',
        );
      if (!user.verifyOtp) {
        throw new BadRequestException('OTP verification required.');
      }

      const hashedPassword = await bcrypt.hash(resetPasswordDto.password, 10);

      user.password = hashedPassword;
      user.otp = null;
      user.otpSendDate = null;
      user.forgotPassword = false;
      user.verifyOtp = false;

      await user.save();

      return {
        statusCode: HttpStatus.OK,
        message: 'Password reset successfully.',
      };
    } catch (error) {
      throw new HttpException(
        error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private sanitizeUser(user: UserDocument) {
    const {
      forgotPassword,
      password,
      otp,
      otpSendDate,
      verifyOtp,
      __v,
      ...safeData
    } = user.toObject();
    return safeData;
  }
}

export function generateJwtToken(user: any): string {
  return jwt.sign({ id: user._id, role: user.role }, 'TOKEN');
}

export const OTP_FUNCTION = {
  getOtpExpiryDate: (): Date => addMinutes(new Date(), 1),
};
