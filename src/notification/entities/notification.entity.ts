import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type NotificationDocument = HydratedDocument<Notification>;

export enum NotificationType {
  NORMAL = 'NORMAL',
  LIKE = 'LIKE',
  UNLIKE = 'UNLIKE',
  COMMENT = 'COMMENT',
  COMMENT_REPLY = 'COMMENT_REPLY',
  COMMENT_LIKE = 'COMMENT_LIKE',
  COMMENT_UNLIKE = 'COMMENT_UNLIKE',
  EVENT_INVITATION = 'EVENT_INVITATION',
}

@Schema({ collection: 'notifications', timestamps: true })
export class Notification {
  @Prop({ type: Types.ObjectId, auto: true })
  id: string;

  @Prop({ type: Types.ObjectId, required: true, ref: 'User', index: true })
  receiverId: string;

  @Prop({ type: Types.ObjectId, required: true, ref: 'User', index: true })
  senderId: string;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  body: string;

  @Prop({
    type: String,
    enum: NotificationType,
    default: NotificationType.NORMAL,
  })
  type: NotificationType;

  @Prop({ type: String, default: null, index: true })
  contextId?: string | null;

  @Prop({ default: false })
  isRead: boolean;

  @Prop({ default: Date.now })
  createdAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

NotificationSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});
