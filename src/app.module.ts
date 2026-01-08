import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { CalendarModule } from './calendar/calendar.module';
import { CategoriesModule } from './categories/categories.module';
import { ClasesModule } from './clases/clases.module';
import { CommentsModule } from './comments/comments.module';
import { CoursesModule } from './courses/courses.module';
import { EventsModule } from './events/events.module';
import { FilterModule } from './filter/filter.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { NotificationModule } from './notification/notification.module';
import { PostsModule } from './posts/posts.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    MongooseModule.forRoot('mongodb://localhost:27017/clubmarea', {
      connectionFactory: (connection) => {
        console.log('connected to mongodb');
        return connection;
      },
    }),
    AuthModule,
    UsersModule,
    ClasesModule,
    CoursesModule,
    CategoriesModule,
    CommentsModule,
    CalendarModule,
    PostsModule,
    NotificationModule,
    EventsModule,
    LeaderboardModule,
    FilterModule,
    SubscriptionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
