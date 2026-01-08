import {
  Controller,
  Get,
  Param,
  Delete,
  UseGuards,
  Patch,
  Post,
  Req,
  Body,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from 'src/auth/lib/jwt-auth.guard';
import { Roles } from 'src/auth/lib/roles.decorator';
import { RolesGuard } from 'src/auth/lib/roles.guard';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  multerProfileImageOptions,
  multerProgressImageOptions,
} from '../common/multer.service';
import { UploadProgressImagesDto } from './dto/progressImage.dto';
import { ActiveTimeDto } from './dto/active-time.dto';
import { AddWeightDto } from './dto/add-weight.dto';
import { FindAllUsersDto } from './dto/find-all-users.dto';
import { BuyPlanDto } from './dto/buy-plan.dto';

@ApiTags('Users Controller')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('admin')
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
  async findAll(@Query() query: FindAllUsersDto) {
    return this.usersService.findAll(query);
  }

  @Get('profile')
  async findMyProfile(@Req() req) {
    const userId = req.user.id;
    return await this.usersService.findOne(userId);
  }

  @Patch('profile')
  @UseInterceptors(FileInterceptor('profileImage', multerProfileImageOptions))
  @ApiConsumes('multipart/form-data')
  async updateMyProfile(
    @Req() req,
    @Body() updateUserDto: UpdateUserDto,
    @UploadedFile() profileImage: Express.Multer.File,
  ) {
    const userId = req.user.id;
    const updatedUser = await this.usersService.updateUser(
      userId,
      updateUserDto,
      profileImage,
    );
    return {
      message: 'User updated successfully',
      data: updatedUser.data,
      profileImage: updatedUser.data?.profileImage || null,
    };
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

  @Post('logout')
  async logout(@Req() req) {
    const userId = req.user.id;
    return await this.usersService.logout(userId);
  }

  @Post('progress/image')
  @UseInterceptors(
    FilesInterceptor('progressImage', 10, multerProgressImageOptions),
  )
  @ApiConsumes('multipart/form-data')
  async addProgressImage(
    @Req() req,
    @Body() uploadProgressImagesDto: UploadProgressImagesDto,
    @UploadedFiles() progressImage: Express.Multer.File[],
  ) {
    const userId = req.user.id;
    return await this.usersService.addProgressImage(
      userId,
      uploadProgressImagesDto,
      progressImage,
    );
  }

  @Get('progress/image')
  async getProgressImage(@Req() req) {
    const userId = req.user.id;
    return await this.usersService.getProgressImage(userId);
  }

  @Get('progress/image/single')
  async getSingleProgressImage(@Req() req, @Query('image') image: string) {
    const userId = req.user.id;
    return await this.usersService.getSingleProgressImage(userId, image);
  }

  @Delete('progress/image')
  async deleteProgressImage(@Req() req, @Query('image') image: string) {
    const userId = req.user.id;
    return await this.usersService.deleteProgressImage(userId, image);
  }

  @Post('active-time')
  async updateActiveUserTime(@Req() req, @Body() userTimeDto: ActiveTimeDto) {
    const userId = req.user.id;
    return await this.usersService.activeUserTime(userId, userTimeDto);
  }

  @Post('weight')
  async addWeight(@Req() req, @Body() addWeightDto: AddWeightDto) {
    const userId = req.user.id;
    return await this.usersService.addWeight(userId, addWeightDto);
  }

  @Get('weight')
  async getWeightData(@Req() req) {
    const userId = req.user.id;
    return await this.usersService.getWeightData(userId);
  }

  @Post('level/upgrade')
  async upgradeLevel(@Req() req) {
    const userId = req.user.id;
    return await this.usersService.upgradeLevel(userId);
  }

  @Post('plan/buy')
  async buyPlan(@Req() req, @Body() buyPlanDto: BuyPlanDto) {
    const userId = req.user.id;
    return await this.usersService.buySubscriptionPlan(userId, buyPlanDto);
  }

  @Get('plan/me')
  async getPlanMe(@Req() req) {
    const userId = req.user.id;
    return await this.usersService.getMyPlan(userId);
  }

  @Get('rank')
  async getUserRank(@Req() req) {
    const userId = req.user.id;
    return await this.usersService.getUserRank(userId);
  }
}
