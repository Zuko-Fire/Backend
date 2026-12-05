import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Delete,
  Put,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/auth/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/auth/roles.guard';
import { Roles } from 'src/common/decorators/auth/roles.decorator';
import { CurrentUser } from 'src/common/decorators/auth/user.decorator';
import { UserDto } from '../users/dto/UserDto';
import { TeamsService } from './teams.service';
import { CreateTeamDto, UpdateTeamDto } from './dto/create-team.dto';
import { AddTeamMemberDto } from './dto/add-team-member.dto';
import { AssignTeamToProjectDto } from './dto/assign-team-to-project.dto';

@ApiTags('Teams')
@ApiBearerAuth('access-token')
@Controller('teams')
@UseGuards(JwtAuthGuard)
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  // ==================== Teams CRUD ====================

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({ summary: 'Создать команду' })
  @ApiBody({ type: CreateTeamDto })
  @ApiResponse({ status: 201, description: 'Команда создана' })
  async create(
    @Body() dto: CreateTeamDto,
    @CurrentUser() user: UserDto,
  ) {
    return this.teamsService.create(dto, user.id!);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({ summary: 'Получить все команды' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({ status: 200, description: 'Список команд' })
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    return this.teamsService.findAll(+page, +limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить команду по ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Команда найдена' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.teamsService.findById(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({ summary: 'Обновить команду' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiBody({ type: UpdateTeamDto })
  @ApiResponse({ status: 200, description: 'Команда обновлена' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTeamDto,
  ) {
    return this.teamsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Удалить команду' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 204, description: 'Команда удалена' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.teamsService.remove(id);
  }

  // ==================== Team Members ====================

  @Post(':teamId/members')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({ summary: 'Добавить участника в команду' })
  @ApiParam({ name: 'teamId', type: Number, example: 1 })
  @ApiBody({ type: AddTeamMemberDto })
  @ApiResponse({ status: 201, description: 'Участник добавлен' })
  @ApiResponse({ status: 409, description: 'Пользователь уже в команде' })
  async addMember(
    @Param('teamId', ParseIntPipe) teamId: number,
    @Body() dto: AddTeamMemberDto,
  ) {
    return this.teamsService.addMember(teamId, dto);
  }

  @Get(':teamId/members')
  @ApiOperation({ summary: 'Получить участников команды' })
  @ApiParam({ name: 'teamId', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Список участников' })
  async getMembers(@Param('teamId', ParseIntPipe) teamId: number) {
    return this.teamsService.getMembers(teamId);
  }

  @Delete(':teamId/members/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({ summary: 'Удалить участника из команды' })
  @ApiParam({ name: 'teamId', type: Number, example: 1 })
  @ApiParam({ name: 'userId', type: Number, example: 5 })
  @ApiResponse({ status: 204, description: 'Участник удалён' })
  async removeMember(
    @Param('teamId', ParseIntPipe) teamId: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    await this.teamsService.removeMember(teamId, userId);
  }

  // ==================== Team ↔ Project ====================

  @Post('projects/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({ summary: 'Привязать команду к проекту' })
  @ApiBody({ type: AssignTeamToProjectDto })
  @ApiResponse({ status: 201, description: 'Команда привязана' })
  @ApiResponse({ status: 409, description: 'Команда уже привязана' })
  async assignTeamToProject(@Body() dto: AssignTeamToProjectDto) {
    return this.teamsService.assignTeamToProject(dto.teamId, dto.projectId);
  }

  @Delete('projects/:projectId/teams/:teamId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiOperation({ summary: 'Отвязать команду от проекта' })
  @ApiParam({ name: 'projectId', type: Number, example: 1 })
  @ApiParam({ name: 'teamId', type: Number, example: 1 })
  @ApiResponse({ status: 204, description: 'Команда отвязана' })
  async removeTeamFromProject(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('teamId', ParseIntPipe) teamId: number,
  ) {
    await this.teamsService.removeTeamFromProject(teamId, projectId);
  }

  @Get(':teamId/projects')
  @ApiOperation({ summary: 'Получить проекты команды' })
  @ApiParam({ name: 'teamId', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Список проектов' })
  async getTeamProjects(@Param('teamId', ParseIntPipe) teamId: number) {
    return this.teamsService.getTeamProjects(teamId);
  }

  @Get('projects/:projectId/teams')
  @ApiOperation({ summary: 'Получить команды проекта' })
  @ApiParam({ name: 'projectId', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Список команд' })
  async getProjectTeams(@Param('projectId', ParseIntPipe) projectId: number) {
    return this.teamsService.getProjectTeams(projectId);
  }
}
