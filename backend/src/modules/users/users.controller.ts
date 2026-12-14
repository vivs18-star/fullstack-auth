import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { VerifiedEmailGuard } from '../../common/guards/verified-email.guard';
import { JwtPayload, UserRole } from '../../domain/types/auth.types';
import { AuthService } from '../auth/auth.service';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile' })
  @ApiResponse({ status: 200, description: 'Returns current user profile' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMe(@CurrentUser() currentUser: JwtPayload) {
    const user = await this.usersService.getProfile(currentUser.sub);
    return { user };
  }

  @Get('verified-workspace')
  @UseGuards(VerifiedEmailGuard)
  @ApiOperation({
    summary: 'Verified-only workspace check (limited access for unverified users)',
  })
  @ApiResponse({ status: 200, description: 'Access granted for verified email' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Email verification required or account deactivated' })
  getVerifiedWorkspace(@CurrentUser() currentUser: JwtPayload) {
    return {
      message: 'Verified workspace access granted.',
      email: currentUser.email,
      checkedAt: new Date().toISOString(),
    };
  }

  @Get()
  @UseGuards(VerifiedEmailGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'List all active/deactivated non-deleted users (ADMIN only)' })
  @ApiResponse({ status: 200, description: 'Returns users' })
  @ApiResponse({ status: 403, description: 'Forbidden — Verified Admin role required' })
  async listAll() {
    const users = await this.usersService.listUsers();
    return { users };
  }

  @Patch(':id/status')
  @UseGuards(VerifiedEmailGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Activate or deactivate a user account (ADMIN only)' })
  @ApiResponse({ status: 200, description: 'User status updated' })
  @ApiResponse({ status: 400, description: 'Cannot deactivate own admin account' })
  @ApiResponse({ status: 403, description: 'Forbidden — Verified Admin role required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() currentUser: JwtPayload,
  ) {
    const user = await this.usersService.updateUserStatus(
      id,
      currentUser.sub,
      dto.isActive,
    );
    return {
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user,
    };
  }

  @Post(':id/resend-verification')
  @UseGuards(VerifiedEmailGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Regenerate and reshare email verification link for an unverified user (ADMIN only)',
  })
  @ApiResponse({ status: 200, description: 'New verification link generated and logged' })
  @ApiResponse({ status: 400, description: 'User already verified or deactivated' })
  @ApiResponse({ status: 403, description: 'Forbidden — Verified Admin role required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async resendVerification(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.authService.adminResendVerification(id);
    return {
      message: `Verification link regenerated for ${result.email}`,
      email: result.email,
      verificationLink: result.verificationLink,
    };
  }

  @Delete(':id')
  @UseGuards(VerifiedEmailGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete a user account (ADMIN only)' })
  @ApiResponse({ status: 200, description: 'User soft-deleted successfully' })
  @ApiResponse({ status: 400, description: 'Cannot delete own admin account' })
  @ApiResponse({ status: 403, description: 'Forbidden — Verified Admin role required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async softDelete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() currentUser: JwtPayload,
  ) {
    await this.usersService.softDeleteUser(id, currentUser.sub);
    return {
      message: 'User soft-deleted successfully',
    };
  }
}
