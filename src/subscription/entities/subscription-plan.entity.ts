import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum SubscriptionType {
  MONTH = 'month',
  THREE_MONTH = '3month',
  SIX_MONTH = '6month',
  ONE_YEAR = '1year',
}

@Schema({ timestamps: true })
export class SubscriptionPlan {
  @Prop({
    type: String,
    enum: Object.values(SubscriptionType),
    required: true,
  })
  subscriptionType: SubscriptionType;

  @Prop({ type: Number, required: true })
  amount: number;

  @Prop({ type: String, required: true })
  currency: string;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;
}

export type SubscriptionPlanDocument = SubscriptionPlan & Document;
export const SubscriptionPlanSchema =
  SchemaFactory.createForClass(SubscriptionPlan);

