import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from './entities/team.entity';
import { TeamMember } from './entities/team-member.entity';
import { TeamProject } from './entities/team-project.entity';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/create-team.dto';
import { AddTeamMemberDto } from './dto/add-team-member.dto';
import { TEAM_MEMBER_ROLES } from './entities/team-member.entity';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private teamRepo: Repository<Team>,
    @InjectRepository(TeamMember)
    private teamMemberRepo: Repository<TeamMember>,
    @InjectRepository(TeamProject)
    private teamProjectRepo: Repository<TeamProject>,
  ) {}

  // ==================== Teams ====================

  async create(dto: CreateTeamDto, createdBy: number): Promise<Team> {
    const team = this.teamRepo.create({
      ...dto,
      createdBy,
    });
    return this.teamRepo.save(team);
  }

  async findAll(page = 1, limit = 10) {
    const [teams, total] = await this.teamRepo.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
    return { data: teams, total, page, limit };
  }

  async findById(id: number): Promise<Team | null> {
    return this.teamRepo.findOne({
      where: { id },
      relations: ['members', 'members.user', 'projects', 'projects.project'],
    });
  }

  async update(id: number, dto: UpdateTeamDto): Promise<Team> {
    const team = await this.teamRepo.findOne({ where: { id } });
    if (!team) {
      throw new NotFoundException('Команда не найдена');
    }
    Object.assign(team, dto);
    return this.teamRepo.save(team);
  }

  async remove(id: number): Promise<void> {
    const team = await this.teamRepo.findOne({ where: { id } });
    if (!team) {
      throw new NotFoundException('Команда не найдена');
    }
    await this.teamRepo.remove(team);
  }

  // ==================== Team Members ====================

  async addMember(teamId: number, dto: AddTeamMemberDto): Promise<TeamMember> {
    // Проверяем существование команды
    const team = await this.teamRepo.findOne({ where: { id: teamId } });
    if (!team) {
      throw new NotFoundException('Команда не найдена');
    }

    // Проверяем, не состоит ли уже пользователь в команде
    const existing = await this.teamMemberRepo.findOne({
      where: { teamId, userId: dto.userId },
    });
    if (existing) {
      throw new ConflictException('Пользователь уже является участником команды');
    }

    const member = this.teamMemberRepo.create({
      teamId,
      userId: dto.userId,
      role: dto.role || TEAM_MEMBER_ROLES.VIEWER,
    });
    return this.teamMemberRepo.save(member);
  }

  async getMembers(teamId: number) {
    return this.teamMemberRepo.find({
      where: { teamId },
      relations: ['user'],
      order: { joinedAt: 'ASC' },
    });
  }

  async removeMember(teamId: number, userId: number): Promise<void> {
    const member = await this.teamMemberRepo.findOne({
      where: { teamId, userId },
    });
    if (!member) {
      throw new NotFoundException('Участник не найден');
    }
    await this.teamMemberRepo.remove(member);
  }

  // ==================== Team ↔ Project ====================

  async assignTeamToProject(teamId: number, projectId: number): Promise<TeamProject> {
    // Проверяем существование
    const team = await this.teamRepo.findOne({ where: { id: teamId } });
    const project = await this.teamProjectRepo
      .createQueryBuilder('tp')
      .leftJoin('tp.project', 'p')
      .where('tp.teamId = :teamId AND tp.projectId = :projectId', { teamId, projectId })
      .getOne();

    if (project) {
      throw new ConflictException('Команда уже привязана к проекту');
    }

    const tp = this.teamProjectRepo.create({ teamId, projectId });
    return this.teamProjectRepo.save(tp);
  }

  async removeTeamFromProject(teamId: number, projectId: number): Promise<void> {
    const tp = await this.teamProjectRepo.findOne({
      where: { teamId, projectId },
    });
    if (!tp) {
      throw new NotFoundException('Привязка не найдена');
    }
    await this.teamProjectRepo.remove(tp);
  }

  async getTeamProjects(teamId: number) {
    return this.teamProjectRepo.find({
      where: { teamId },
      relations: ['project'],
    });
  }

  async getProjectTeams(projectId: number) {
    return this.teamProjectRepo.find({
      where: { projectId },
      relations: ['team', 'team.members', 'team.members.user'],
    });
  }

  // ==================== Access Control ====================

  /**
   * Проверяет, состоит ли пользователь в команде, привязанной к проекту
   */
  async isUserInTeamForProject(userId: number, projectId: number): Promise<boolean> {
    const result = await this.teamMemberRepo
      .createQueryBuilder('tm')
      .innerJoin('tm.team', 't')
      .innerJoin('t.projects', 'tp')
      .where('tm.userId = :userId', { userId })
      .andWhere('tp.projectId = :projectId', { projectId })
      .getCount();

    return result > 0;
  }

  /**
   * Получает роль пользователя в команде для конкретного проекта
   */
  async getUserRoleInProject(userId: number, projectId: number): Promise<string | null> {
    const result = await this.teamMemberRepo
      .createQueryBuilder('tm')
      .innerJoin('tm.team', 't')
      .innerJoin('t.projects', 'tp')
      .where('tm.userId = :userId', { userId })
      .andWhere('tp.projectId = :projectId', { projectId })
      .getOne();

    return result?.role || null;
  }

  /**
   * Проверяет, является ли пользователь админом команды для проекта
   */
  async isUserTeamAdmin(userId: number, projectId: number): Promise<boolean> {
    const role = await this.getUserRoleInProject(userId, projectId);
    return role === TEAM_MEMBER_ROLES.ADMIN;
  }
}
