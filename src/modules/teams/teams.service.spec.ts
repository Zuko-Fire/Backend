import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TeamsService } from './teams.service';
import { Team } from './entities/team.entity';
import { TeamMember } from './entities/team-member.entity';
import { TeamProject } from './entities/team-project.entity';
import {
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

describe('TeamsService', () => {
  let service: TeamsService;

  const mockTeamRepo = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockTeamMemberRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockTeamProjectRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeamsService,
        {
          provide: getRepositoryToken(Team),
          useValue: mockTeamRepo,
        },
        {
          provide: getRepositoryToken(TeamMember),
          useValue: mockTeamMemberRepo,
        },
        {
          provide: getRepositoryToken(TeamProject),
          useValue: mockTeamProjectRepo,
        },
      ],
    }).compile();

    service = module.get<TeamsService>(TeamsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ==================== Teams CRUD ====================

  describe('create', () => {
    it('should create a team', async () => {
      const dto = { name: 'Test Team', description: 'Test' };
      const newTeam = { id: 1, ...dto, createdBy: 1, createdAt: new Date() };

      mockTeamRepo.create.mockReturnValue(newTeam);
      mockTeamRepo.save.mockResolvedValue(newTeam);

      const result = await service.create(dto, 1);

      expect(mockTeamRepo.create).toHaveBeenCalledWith({
        ...dto,
        createdBy: 1,
      });
      expect(mockTeamRepo.save).toHaveBeenCalledWith(newTeam);
      expect(result).toEqual(newTeam);
    });
  });

  describe('findAll', () => {
    it('should return paginated teams', async () => {
      const teams = [
        { id: 1, name: 'Team 1' },
        { id: 2, name: 'Team 2' },
      ];
      mockTeamRepo.findAndCount.mockResolvedValue([teams, 2]);

      const result = await service.findAll(1, 10);

      expect(result).toEqual({
        data: teams,
        total: 2,
        page: 1,
        limit: 10,
      });
    });

    it('should handle pagination correctly', async () => {
      mockTeamRepo.findAndCount.mockResolvedValue([[], 0]);

      const result = await service.findAll(2, 5);

      expect(result.page).toBe(2);
      expect(result.limit).toBe(5);
      expect(mockTeamRepo.findAndCount).toHaveBeenCalledWith({
        skip: 5,
        take: 5,
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('findById', () => {
    it('should return a team with relations', async () => {
      const team = {
        id: 1,
        name: 'Test Team',
        members: [],
        projects: [],
      };
      mockTeamRepo.findOne.mockResolvedValue(team);

      const result = await service.findById(1);

      expect(result).toEqual(team);
      expect(mockTeamRepo.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['members', 'members.user', 'projects', 'projects.project'],
      });
    });

    it('should return null when team not found', async () => {
      mockTeamRepo.findOne.mockResolvedValue(null);

      const result = await service.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a team', async () => {
      const existingTeam = { id: 1, name: 'Old Name' };
      const updatedTeam = { id: 1, name: 'New Name' };

      mockTeamRepo.findOne.mockResolvedValue(existingTeam);
      mockTeamRepo.save.mockResolvedValue(updatedTeam);

      const result = await service.update(1, { name: 'New Name' });

      expect(result).toEqual(updatedTeam);
    });

    it('should throw NotFoundException when team not found', async () => {
      mockTeamRepo.findOne.mockResolvedValue(null);

      await expect(service.update(999, { name: 'Test' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should remove a team', async () => {
      const team = { id: 1, name: 'Team' };
      mockTeamRepo.findOne.mockResolvedValue(team);

      await service.remove(1);

      expect(mockTeamRepo.remove).toHaveBeenCalledWith(team);
    });

    it('should throw NotFoundException when team not found', async () => {
      mockTeamRepo.findOne.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ==================== Team Members ====================

  describe('addMember', () => {
    it('should add a member to a team', async () => {
      const team = { id: 1, name: 'Team' };
      const newMember = { id: 1, teamId: 1, userId: 5, role: 'editor' };

      mockTeamRepo.findOne.mockResolvedValue(team);
      mockTeamMemberRepo.findOne.mockResolvedValue(null);
      mockTeamMemberRepo.create.mockReturnValue(newMember);
      mockTeamMemberRepo.save.mockResolvedValue(newMember);

      const result = await service.addMember(1, { userId: 5, role: 'editor' });

      expect(result).toEqual(newMember);
    });

    it('should throw NotFoundException when team not found', async () => {
      mockTeamRepo.findOne.mockResolvedValue(null);

      await expect(
        service.addMember(999, { userId: 5 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when user is already a member', async () => {
      mockTeamRepo.findOne.mockResolvedValue({ id: 1 });
      mockTeamMemberRepo.findOne.mockResolvedValue({
        id: 1,
        teamId: 1,
        userId: 5,
      });

      await expect(
        service.addMember(1, { userId: 5 }),
      ).rejects.toThrow(ConflictException);
    });

    it('should default to VIEWER role when not specified', async () => {
      mockTeamRepo.findOne.mockResolvedValue({ id: 1 });
      mockTeamMemberRepo.findOne.mockResolvedValue(null);
      mockTeamMemberRepo.create.mockReturnValue({
        id: 1,
        teamId: 1,
        userId: 5,
        role: 'viewer',
      });
      mockTeamMemberRepo.save.mockResolvedValue({
        id: 1,
        teamId: 1,
        userId: 5,
        role: 'viewer',
      });

      const result = await service.addMember(1, { userId: 5 });

      expect(result.role).toBe('viewer');
    });
  });

  describe('getMembers', () => {
    it('should return team members', async () => {
      const members = [
        { id: 1, userId: 5, role: 'editor', user: { id: 5, name: 'Test' } },
      ];
      mockTeamMemberRepo.find.mockResolvedValue(members);

      const result = await service.getMembers(1);

      expect(result).toEqual(members);
      expect(mockTeamMemberRepo.find).toHaveBeenCalledWith({
        where: { teamId: 1 },
        relations: ['user'],
        order: { joinedAt: 'ASC' },
      });
    });
  });

  describe('removeMember', () => {
    it('should remove a member from a team', async () => {
      const member = { id: 1, teamId: 1, userId: 5 };
      mockTeamMemberRepo.findOne.mockResolvedValue(member);

      await service.removeMember(1, 5);

      expect(mockTeamMemberRepo.remove).toHaveBeenCalledWith(member);
    });

    it('should throw NotFoundException when member not found', async () => {
      mockTeamMemberRepo.findOne.mockResolvedValue(null);

      await expect(service.removeMember(1, 999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ==================== Team ↔ Project ====================

  describe('assignTeamToProject', () => {
    it('should assign a team to a project', async () => {
      const assignment = { id: 1, teamId: 1, projectId: 5 };

      mockTeamRepo.findOne.mockResolvedValue({ id: 1 });
      mockTeamProjectRepo.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
        leftJoin: jest.fn().mockReturnThis(),
      });
      mockTeamProjectRepo.create.mockReturnValue(assignment);
      mockTeamProjectRepo.save.mockResolvedValue(assignment);

      const result = await service.assignTeamToProject(1, 5);

      expect(result).toEqual(assignment);
    });

    it('should throw ConflictException when team is already assigned to project', async () => {
      mockTeamRepo.findOne.mockResolvedValue({ id: 1 });
      mockTeamProjectRepo.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 1 }),
        leftJoin: jest.fn().mockReturnThis(),
      });

      await expect(
        service.assignTeamToProject(1, 5),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('removeTeamFromProject', () => {
    it('should remove a team from a project', async () => {
      const assignment = { id: 1, teamId: 1, projectId: 5 };
      mockTeamProjectRepo.findOne.mockResolvedValue(assignment);

      await service.removeTeamFromProject(1, 5);

      expect(mockTeamProjectRepo.remove).toHaveBeenCalledWith(assignment);
    });

    it('should throw NotFoundException when assignment not found', async () => {
      mockTeamProjectRepo.findOne.mockResolvedValue(null);

      await expect(service.removeTeamFromProject(1, 999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getTeamProjects', () => {
    it('should return projects for a team', async () => {
      const projects = [
        { id: 1, teamId: 1, project: { id: 1, name: 'Project 1' } },
      ];
      mockTeamProjectRepo.find.mockResolvedValue(projects);

      const result = await service.getTeamProjects(1);

      expect(result).toEqual(projects);
    });
  });

  describe('getProjectTeams', () => {
    it('should return teams for a project', async () => {
      const teams = [
        {
          id: 1,
          projectId: 1,
          team: {
            id: 1,
            name: 'Team',
            members: [{ user: { id: 5, name: 'Test' }, role: 'editor' }],
          },
        },
      ];
      mockTeamProjectRepo.find.mockResolvedValue(teams);

      const result = await service.getProjectTeams(1);

      expect(result).toEqual(teams);
    });
  });

  // ==================== Access Control ====================

  describe('isUserInTeamForProject', () => {
    it('should return true when user is in a team for the project', async () => {
      mockTeamMemberRepo.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
      });

      const result = await service.isUserInTeamForProject(5, 1);

      expect(result).toBe(true);
    });

    it('should return false when user is not in a team for the project', async () => {
      mockTeamMemberRepo.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(0),
      });

      const result = await service.isUserInTeamForProject(5, 1);

      expect(result).toBe(false);
    });
  });

  describe('getUserRoleInProject', () => {
    it('should return user role in team for project', async () => {
      mockTeamMemberRepo.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ role: 'editor' }),
      });

      const result = await service.getUserRoleInProject(5, 1);

      expect(result).toBe('editor');
    });

    it('should return null when user has no role in project', async () => {
      mockTeamMemberRepo.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      });

      const result = await service.getUserRoleInProject(5, 1);

      expect(result).toBeNull();
    });
  });

  describe('isUserTeamAdmin', () => {
    it('should return true when user is team admin', async () => {
      mockTeamMemberRepo.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ role: 'admin' }),
      });

      const result = await service.isUserTeamAdmin(5, 1);

      expect(result).toBe(true);
    });

    it('should return false when user is not team admin', async () => {
      mockTeamMemberRepo.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ role: 'editor' }),
      });

      const result = await service.isUserTeamAdmin(5, 1);

      expect(result).toBe(false);
    });

    it('should return false when user has no role', async () => {
      mockTeamMemberRepo.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      });

      const result = await service.isUserTeamAdmin(5, 1);

      expect(result).toBe(false);
    });
  });
});
