import { Test, TestingModule } from '@nestjs/testing';
import { TeamsController } from './teams.controller';
import { TeamsService } from './teams.service';
import { CreateTeamDto, UpdateTeamDto } from './dto/create-team.dto';
import { AddTeamMemberDto } from './dto/add-team-member.dto';
import { AssignTeamToProjectDto } from './dto/assign-team-to-project.dto';

describe('TeamsController', () => {
  let controller: TeamsController;
  let teamsService: TeamsService;

  const mockTeamsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    addMember: jest.fn(),
    getMembers: jest.fn(),
    removeMember: jest.fn(),
    assignTeamToProject: jest.fn(),
    removeTeamFromProject: jest.fn(),
    getTeamProjects: jest.fn(),
    getProjectTeams: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TeamsController],
      providers: [
        {
          provide: TeamsService,
          useValue: mockTeamsService,
        },
      ],
    }).compile();

    controller = module.get<TeamsController>(TeamsController);
    teamsService = module.get<TeamsService>(TeamsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ==================== Teams CRUD ====================

  describe('create', () => {
    it('should create a team', async () => {
      const dto: CreateTeamDto = { name: 'Test Team', description: 'Test' };
      const user = { id: 1, name: 'Admin' };
      const createdTeam = { id: 1, ...dto, createdBy: 1 };

      mockTeamsService.create.mockResolvedValue(createdTeam);

      const result = await controller.create(dto, user as any);

      expect(mockTeamsService.create).toHaveBeenCalledWith(dto, 1);
      expect(result).toEqual(createdTeam);
    });
  });

  describe('findAll', () => {
    it('should return paginated teams', async () => {
      const paginatedTeams = {
        data: [{ id: 1, name: 'Team 1' }],
        total: 1,
        page: 1,
        limit: 10,
      };
      mockTeamsService.findAll.mockResolvedValue(paginatedTeams);

      const result = await controller.findAll(1, 10);

      expect(result).toEqual(paginatedTeams);
      expect(mockTeamsService.findAll).toHaveBeenCalledWith(1, 10);
    });

    it('should use default pagination values', async () => {
      const paginatedTeams = {
        data: [],
        total: 0,
        page: 1,
        limit: 10,
      };
      mockTeamsService.findAll.mockResolvedValue(paginatedTeams);

      await controller.findAll();

      expect(mockTeamsService.findAll).toHaveBeenCalledWith(1, 10);
    });
  });

  describe('findOne', () => {
    it('should return a team by id', async () => {
      const team = { id: 1, name: 'Test Team' };
      mockTeamsService.findById.mockResolvedValue(team);

      const result = await controller.findOne(1);

      expect(result).toEqual(team);
      expect(mockTeamsService.findById).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    it('should update a team', async () => {
      const dto: UpdateTeamDto = { name: 'Updated Team' };
      const updatedTeam = { id: 1, name: 'Updated Team' };

      mockTeamsService.update.mockResolvedValue(updatedTeam);

      const result = await controller.update(1, dto);

      expect(result).toEqual(updatedTeam);
      expect(mockTeamsService.update).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('remove', () => {
    it('should remove a team', async () => {
      mockTeamsService.remove.mockResolvedValue(undefined);

      await controller.remove(1);

      expect(mockTeamsService.remove).toHaveBeenCalledWith(1);
    });
  });

  // ==================== Team Members ====================

  describe('addMember', () => {
    it('should add a member to a team', async () => {
      const dto: AddTeamMemberDto = { userId: 5, role: 'editor' };
      const member = { id: 1, teamId: 1, userId: 5, role: 'editor' };

      mockTeamsService.addMember.mockResolvedValue(member);

      const result = await controller.addMember(1, dto);

      expect(result).toEqual(member);
      expect(mockTeamsService.addMember).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('getMembers', () => {
    it('should return team members', async () => {
      const members = [
        { id: 1, userId: 5, role: 'editor', user: { id: 5, name: 'Test' } },
      ];
      mockTeamsService.getMembers.mockResolvedValue(members);

      const result = await controller.getMembers(1);

      expect(result).toEqual(members);
      expect(mockTeamsService.getMembers).toHaveBeenCalledWith(1);
    });
  });

  describe('removeMember', () => {
    it('should remove a member from a team', async () => {
      mockTeamsService.removeMember.mockResolvedValue(undefined);

      await controller.removeMember(1, 5);

      expect(mockTeamsService.removeMember).toHaveBeenCalledWith(1, 5);
    });
  });

  // ==================== Team ↔ Project ====================

  describe('assignTeamToProject', () => {
    it('should assign a team to a project', async () => {
      const dto: AssignTeamToProjectDto = { teamId: 1, projectId: 5 };
      const assignment = { id: 1, teamId: 1, projectId: 5 };

      mockTeamsService.assignTeamToProject.mockResolvedValue(assignment);

      const result = await controller.assignTeamToProject(dto);

      expect(result).toEqual(assignment);
      expect(mockTeamsService.assignTeamToProject).toHaveBeenCalledWith(
        1,
        5,
      );
    });
  });

  describe('removeTeamFromProject', () => {
    it('should remove a team from a project', async () => {
      mockTeamsService.removeTeamFromProject.mockResolvedValue(undefined);

      await controller.removeTeamFromProject(1, 5);

      expect(mockTeamsService.removeTeamFromProject).toHaveBeenCalledWith(
        5,
        1,
      );
    });
  });

  describe('getTeamProjects', () => {
    it('should return projects for a team', async () => {
      const projects = [
        { id: 1, teamId: 1, project: { id: 1, name: 'Project 1' } },
      ];
      mockTeamsService.getTeamProjects.mockResolvedValue(projects);

      const result = await controller.getTeamProjects(1);

      expect(result).toEqual(projects);
      expect(mockTeamsService.getTeamProjects).toHaveBeenCalledWith(1);
    });
  });

  describe('getProjectTeams', () => {
    it('should return teams for a project', async () => {
      const teams = [
        {
          id: 1,
          projectId: 1,
          team: { id: 1, name: 'Team' },
        },
      ];
      mockTeamsService.getProjectTeams.mockResolvedValue(teams);

      const result = await controller.getProjectTeams(1);

      expect(result).toEqual(teams);
      expect(mockTeamsService.getProjectTeams).toHaveBeenCalledWith(1);
    });
  });
});
