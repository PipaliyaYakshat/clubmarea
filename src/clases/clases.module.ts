import { Module } from '@nestjs/common';
import { ClasesService } from './clases.service';
import { ClasesController } from './clases.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Clase, ClaseSchema } from './entities/clase.entity';
import { User, UserSchema } from '../users/entities/user.entity';
import { Course, CourseSchema } from '../courses/entities/course.entity';
import {
  Category,
  CategorySchema,
} from '../categories/entities/category.entity';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Clase.name, schema: ClaseSchema }]),
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    MongooseModule.forFeature([{ name: Course.name, schema: CourseSchema }]),
    MongooseModule.forFeature([
      { name: Category.name, schema: CategorySchema },
    ]),
  ],
  controllers: [ClasesController],
  providers: [ClasesService],
  exports: [ClasesService],
})
export class ClasesModule {}
