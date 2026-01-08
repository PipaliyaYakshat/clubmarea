import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  firstName: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  password: string;

  @Prop({ required: true, unique: true })
  phoneNo: string;

  @Prop({ required: true })
  countryCode: string;

  @Prop({ type: Number, default: null })
  otp: number | null;

  @Prop({ type: Date, default: null })
  otpSendDate: Date | null;

  @Prop({ default: false })
  forgotPassword: boolean;

  @Prop({ type: Boolean, default: false })
  verifyOtp: boolean;

  @Prop({ type: String, default: 'user' })
  role: string;

  @Prop({ type: String, default: null })
  profileImage: string | null;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: String, default: null })
  fcmToken: string | null;

  @Prop({
    type: String,
    enum: Object.values(UserStatus),
    default: UserStatus.ACTIVE,
  })
  status: UserStatus;

  @Prop({ type: [String], default: [] })
  progressImage: string[];

  @Prop({
    type: Number,
    default: null,
  })
  activeTime: number | null;

  @Prop({ type: Date, default: null })
  todayDate: Date | null;

  @Prop({ type: Number, default: null })
  weightLbs: number | null;

  @Prop({ type: Date, default: null })
  weightStartDate: Date | null;

  @Prop({ type: Number, default: null })
  weightStartLbs: number | null;

  @Prop({
    type: [
      {
        weightLbs: { type: Number, required: true },
        date: { type: Date, required: true },
      },
    ],
    default: [],
  })
  weightHistory: Array<{ weightLbs: number; date: Date }>;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Clase' }], default: [] })
  favoriteClasses: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Clase' }], default: [] })
  completedClasses: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Course' }], default: [] })
  favoriteCourses: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Course' }], default: [] })
  joinedCourses: Types.ObjectId[];

  @Prop({ type: Number, default: 0 })
  points: number;

  @Prop({ type: Number, default: 1 })
  level: number;

  @Prop({ type: Number, default: 0 })
  totalPost: number;

  @Prop({ type: Number, default: 0 })
  totalComment: number;

  @Prop({ type: Number, default: 0 })
  totalPoint: number;

  @Prop({ type: Boolean, default: false })
  isPayment: boolean;

  @Prop({ type: String, default: null })
  purchasePlanType: string | null;

  @Prop({ type: Types.ObjectId, ref: 'SubscriptionPlan', default: null })
  purchasePlanId: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  startPlanDate: Date | null;

  @Prop({ type: Date, default: null })
  expirePlanDate: Date | null;

  @Prop({ type: String, default: null })
  cardNumber: string | null;

  @Prop()
  createdAt: Date;

  @Prop()
  updatedAt: Date;
}

export type UserDocument = User & Document;
export const UserSchema = SchemaFactory.createForClass(User);
