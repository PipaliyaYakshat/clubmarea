import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Clase {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  video: string;

  @Prop({ type: Number, required: true })
  duration: number;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Category' }], default: [] })
  categories: Types.ObjectId[];
}

export type ClaseDocument = Clase & Document;
export const ClaseSchema = SchemaFactory.createForClass(Clase);
