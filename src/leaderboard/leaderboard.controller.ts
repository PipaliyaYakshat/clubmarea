import { Controller, Get, UseGuards } from '@nestjs/common';
import { LeaderboardService } from './leaderboard.service';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/lib/jwt-auth.guard';
import { RolesGuard } from 'src/auth/lib/roles.guard';

@ApiTags('Leaderboard Controller')
@Controller('leaderboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('access-token')
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  @Get('7days')
  getLeaderboard7Days() {
    return this.leaderboardService.getLeaderboard7Days();
  }

  @Get('30days')
  getLeaderboard30Days() {
    return this.leaderboardService.getLeaderboard30Days();
  }

  @Get('alltime')
  getLeaderboardAllTime() {
    return this.leaderboardService.getLeaderboardAllTime();
  }
}
