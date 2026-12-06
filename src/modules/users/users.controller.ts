import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  UseGuards,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from 'src/common/guards/auth/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/auth/roles.guard';
import { PermissionsService } from 'src/common/services/permissions.service';
import { Roles } from 'src/common/decorators/auth/roles.decorator';
import { CurrentUser } from 'src/common/decorators/auth/user.decorator';
import { UserDto } from './dto/UserDto';
import { CreateUserDto, CreateUserResponseDto } from './dto/CreateUserDto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiQuery,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
  constructor(
    private readonly userService: UsersService,
    private readonly permissionsService: PermissionsService,
  ) {}

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Retrieve logged-in user profile' })
  @ApiResponse({ status: 200, description: 'Current user data', type: UserDto })
  getProfile(@CurrentUser() user: UserDto) {
    return user;
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({ summary: 'Получить всех пользователей (только админы)' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({ status: 200, description: 'Список всех пользователей' })
  @ApiResponse({ status: 403, description: 'Доступ только для админов' })
  async findAll(@Query('page') page = 1, @Query('limit') limit = 10) {
    return this.userService.findAllUsers(+page, +limit);
  }

  // ==================== Create User ====================

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({
    summary: 'Создать пользователя (автогенерация пароля)',
    description:
      'Пароль генерируется автоматически. Plain password возвращается один раз.',
  })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({
    status: 201,
    description: 'Пользователь создан, пароль сгенерирован',
    type: CreateUserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные или email занят',
  })
  @ApiResponse({ status: 403, description: 'Доступ только для админов' })
  async createUser(@Body() dto: CreateUserDto) {
    return this.userService.createUser(dto);
  }

  // ==================== Permissions CRUD ====================

  @Get('permissions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Получить словарь всех permissions (флагов)' })
  @ApiResponse({ status: 200, description: 'Список всех permissions' })
  async getAllPermissions() {
    return this.permissionsService.getAllPermissions();
  }

  @Post('permissions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Добавить новый permission в словарь' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'reports:export' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Permission добавлен' })
  @ApiResponse({ status: 409, description: 'Permission уже существует' })
  @ApiResponse({ status: 403, description: 'Доступ только для super_admin' })
  async createPermission(@Body() dto: { name: string }) {
    return this.permissionsService.createPermission(dto.name);
  }

  @Put('permissions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Редактировать permission' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'reports:export' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Permission обновлён' })
  @ApiResponse({ status: 404, description: 'Permission не найден' })
  @ApiResponse({ status: 403, description: 'Доступ только для super_admin' })
  async updatePermission(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { name: string },
  ) {
    return this.permissionsService.updatePermission(id, dto.name);
  }

  @Delete('permissions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Удалить permission из словаря' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 204, description: 'Permission удалён' })
  @ApiResponse({ status: 404, description: 'Permission не найден' })
  @ApiResponse({ status: 403, description: 'Доступ только для super_admin' })
  async deletePermission(@Param('id', ParseIntPipe) id: number) {
    return this.permissionsService.deletePermission(id);
  }
}
