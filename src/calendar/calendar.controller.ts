import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CalendarService } from './calendar.service';
import { AddToCalendarDto } from './dto/add-to-calendar.dto';
import { GetCalendarDto } from './dto/get-calendar.dto';
import { JwtAuthGuard } from '../auth/lib/jwt-auth.guard';
import { RolesGuard } from '../auth/lib/roles.guard';

@ApiTags('Calendar Controller')
@Controller('calendar')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Post('add')
  async addToCalendar(
    @Request() req,
    @Body() addToCalendarDto: AddToCalendarDto,
  ) {
    return this.calendarService.addToCalendar(req.user.id, addToCalendarDto);
  }

  @Get('course-class')
  @ApiOperation({
    summary: 'Get calendar entries with courses and classes',
    description:
      'Retrieve calendar entries filtered by month or date range, with pagination. When month is provided (YYYY-MM format), returns all data for that month.',
  })
  @ApiResponse({
    status: 200,
    description: 'Calendar entries retrieved successfully',
  })
  async getCalendarCourseAndClass(
    @Request() req,
    @Query() getCalendarDto: GetCalendarDto,
  ) {
    return this.calendarService.getCalendarCourseAndClass(
      req.user.id,
      getCalendarDto,
    );
  }

  @Delete('remove/:calendarId')
  async removeFromCalendar(@Param('calendarId') calendarId: string) {
    return this.calendarService.removeFromCalendar(calendarId);
  }
}
