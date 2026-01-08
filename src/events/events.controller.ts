import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  Query,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { FindAllEventsDto } from './dto/find-all-events.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/lib/jwt-auth.guard';
import { RolesGuard } from 'src/auth/lib/roles.guard';
import { Roles } from 'src/auth/lib/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerEventImageOptions } from '../common/multer.service';

@ApiTags('Events Controller')
@Controller('events')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @Roles('admin')
  @UseInterceptors(FileInterceptor('eventImage', multerEventImageOptions))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: CreateEventDto })
  async create(
    @Body() createEventDto: CreateEventDto,
    @UploadedFile() eventImage: Express.Multer.File,
    @Req() req,
  ) {
    const userId = req.user.id;
    const result = await this.eventsService.create(
      createEventDto,
      eventImage,
      userId,
    );
    return {
      ...result,
      eventImage: result.data?.eventImage || null,
    };
  }

  @Get()
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (starts from 1, default 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of items per page (default 10)',
    example: 10,
  })
  findAll(@Query() query: FindAllEventsDto) {
    return this.eventsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Patch(':id')
  @Roles('admin')
  @UseInterceptors(FileInterceptor('eventImage', multerEventImageOptions))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UpdateEventDto })
  async update(
    @Param('id') id: string,
    @Body() updateEventDto: UpdateEventDto,
    @UploadedFile() eventImage?: Express.Multer.File,
  ) {
    const result = await this.eventsService.update(
      id,
      updateEventDto,
      eventImage,
    );
    return {
      ...result,
      eventImage: result.data?.eventImage || null,
    };
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }
}
