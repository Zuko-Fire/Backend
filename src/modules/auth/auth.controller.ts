// auth/auth.controller.ts
import { Controller, Get, Post, Req, Res, UseGuards, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Roles } from 'src/common/decorators/auth/roles.decorator';
import { User } from 'src/common/decorators/auth/user.decorator';
import { JwtAuthGuard } from 'src/common/guards/auth/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/auth/roles.guard';
import { LocalAuthGuard } from 'src/common/guards/auth/local-auth.guard';
import { LoginDto } from './dto/LoginDto';
import { RefreshDto } from './dto/RefreshDto';
import { ForgotPasswordDto, ForgotPasswordResponseDto } from './dto/ForgotPasswordDto';
import { ResetPasswordDto, ResetPasswordResponseDto } from './dto/ResetPasswordDto';
import { UserDto } from '../users/dto/UserDto';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import type { Response } from 'express';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @UseGuards(LocalAuthGuard)
  @ApiOperation({ summary: 'Log in with email and password' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 201,
    description: 'Returns access and refresh tokens.',
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials.' })
  login(
    @Req() req: Request & { user: UserDto },
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.login(req.user, res);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token using a refresh token' })
  @ApiBody({ type: RefreshDto })
  @ApiResponse({
    status: 201,
    description:
      'New access token returned. Refresh token set in httpOnly cookie.',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid or expired refresh token.',
  })
  refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.authService.refreshToken(res, req);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile returned.',
    type: UserDto,
  })
  getProfile(@User() user: UserDto) {
    return user;
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({ summary: 'Admin-only example endpoint' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'Admin data returned.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  getAdminData() {
    return { message: 'Admin access granted' };
  }

  // ==================== Password Reset ====================

  @Post('forgot-password')
  @ApiOperation({ summary: 'Запрос на сброс пароля' })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Новый пароль сгенерирован (в разработке — возвращается в ответе)',
    type: ForgotPasswordResponseDto,
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Сброс пароля по токену' })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Пароль успешно изменён',
    type: ResetPasswordResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Недействительный или истёкший токен',
  })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }
}
