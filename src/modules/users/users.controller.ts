import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Param,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from 'src/common/guards/auth/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/auth/roles.guard';
import { FlagsGuard } from 'src/common/guards/auth/flags.guard';
import { Roles } from 'src/common/decorators/auth/roles.decorator';
import { Flags } from 'src/common/decorators/auth/flags.decorator';
import { CurrentUser } from 'src/common/decorators/auth/user.decorator';
import { UserDto } from './dto/UserDto';
import { CreateUserDto } from './dto/CreateUserDto';
import { GeneratePasswordResponseDto } from './dto/GeneratePasswordResponseDto';
import { PermissionsService } from 'src/common/services/permissions.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly userService: UsersService,
    private readonly permissionsService: PermissionsService,
  ) {}

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Retrieve logged-in user profile' })
  @ApiResponse({ status: 200, description: 'Current user data', type: UserDto })
  getProfile(@CurrentUser() user: UserDto) {
    return user;
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Получить всех пользователей (только админы)' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({ status: 200, description: 'Список всех пользователей' })
  @ApiResponse({ status: 403, description: 'Доступ только для админов' })
  async findAll(@Query('page') page = 1, @Query('limit') limit = 10) {
    return this.userService.findAllUsers(+page, +limit);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Создать пользователя (только админы)' })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: 'Пользователь создан' })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные или email занят',
  })
  @ApiResponse({ status: 403, description: 'Доступ только для админов' })
  async createUser(@Body() dto: CreateUserDto) {
    return this.userService.createUser(dto);
  }

  @Post(':id/generate-password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Сгенерировать новый пароль для пользователя (только super_admin)',
  })
  @ApiResponse({
    status: 200,
    description: 'Пароль сгенерирован и сохранён',
    type: GeneratePasswordResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Пользователь не найден',
  })
  @ApiResponse({
    status: 403,
    description: 'Доступ только для super_admin',
  })
  async generatePassword(@Param('id') id: string) {
    return this.userService.generatePasswordForUser(+id);
  }

  @Get('permissions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Получить словарь всех permissions (флагов)' })
  @ApiResponse({ status: 200, description: 'Список всех permissions' })
  async getAllPermissions() {
    return this.permissionsService.getAllPermissions();
  }
}
