import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { FilterService } from './filter.service';
import { FilterByNameDto, SelectType } from './dto/filter-by-name.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiQuery,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/lib/jwt-auth.guard';
import { RolesGuard } from '../auth/lib/roles.guard';

@ApiTags('Filter Controller')
@Controller('filter')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class FilterController {
  constructor(private readonly filterService: FilterService) {}

  @Get('getfilterdata')
  @ApiOperation({ summary: 'Filter classes and courses by multiple criteria' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (starts from 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of items per page',
  })
  @ApiQuery({
    name: 'className',
    required: false,
    type: String,
    description: 'Filter by class name (case-insensitive partial match)',
  })
  @ApiQuery({
    name: 'courseName',
    required: false,
    type: String,
    description: 'Filter by course name/title (case-insensitive partial match)',
  })
  @ApiQuery({
    name: 'duration',
    required: false,
    type: String,
    description:
      'Filter by duration range. Options: "5-10 min", "10-20 min", "20-30 min", "30-45 min", "45+ min"',
  })
  @ApiQuery({
    name: 'intensity',
    required: false,
    type: String,
    description: 'Filter by intensity. Options: "Low", "Media", "High"',
  })
  @ApiQuery({
    name: 'objectiveByArea',
    required: false,
    type: String,
    description: 'Filter by objective by area',
  })
  @ApiQuery({
    name: 'categories',
    required: false,
    type: String,
    description: 'Filter by category',
  })
  @ApiQuery({
    name: 'equipment',
    required: false,
    type: String,
    description: 'Filter by equipment',
  })
  @ApiQuery({
    name: 'coaches',
    required: false,
    type: String,
    description: 'Filter by coach name',
  })
  @ApiQuery({
    name: 'select',
    required: false,
    enum: SelectType,
    description: 'Select type: "class" or "course". If "class" is selected, only class data will be returned. If "course" is selected, only course data will be returned.',
  })
  @ApiResponse({
    status: 200,
    description: 'Filtered data retrieved successfully',
  })
  getFilterData(@Query() query: FilterByNameDto) {
    return this.filterService.getFilterData(query);
  }
}
