// Mock Document entity — must be before any imports
const mockDocumentSave = jest.fn();
const mockDocumentFindOne = jest.fn();
const mockDocumentFind = jest.fn();

// Document is used as both a class (new Document()) and static methods (Document.save)
class MockDocument {
  name: string;
  type: number;
  filePath: string;
  fileSize: number;
  mimeType: string;
  project_id: number;
  land_plot_id: number;
  uploaded_by: number;
  description: string;
}
MockDocument.save = mockDocumentSave;
MockDocument.findOne = mockDocumentFindOne;
MockDocument.find = mockDocumentFind;

jest.mock('./entities/document.entity', () => ({
  Document: MockDocument,
}));

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ProjectService } from './project.service';
import { Project } from './entities/project.entity';
import { Polygon } from './entities/polygon.entity';
import { LandPlot } from './entities/land-plot.entity';
import { MapView } from './entities/map-view.entity';
import { ProjectMembers } from './entities/project-members.entity';
import { User } from '../users/entities/user.entity';
import { LayerFolder } from './entities/layer-folder.entity';
import { LayerObject } from './entities/layer-object.entity';
import { Comment } from './entities/comment.entity';
import { Event } from './entities/event.entity';
import { TeamProject } from '../teams/entities/team-project.entity';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { S3StorageService } from 'src/common/services/s3-storage.service';

const mockProjectRepo = {
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  QueryBuilder: jest.fn(),
};

const mockPolygonRepo = {
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  createQueryBuilder: jest.fn(),
};

const mockLandPlotRepo = {
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

const mockMapViewRepo = {
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockMembersRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockUserRepo = {
  findOne: jest.fn(),
  findAndCount: jest.fn(),
  update: jest.fn(),
};

const mockLayerFolderRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
  createQueryBuilder: jest.fn(),
};

const mockLayerObjectRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockCommentRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockEventRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockTeamProjectRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  createQueryBuilder: jest.fn(),
};

const mockDataSource = {
  createQueryBuilder: jest.fn(),
};

const mockS3Service = {
  uploadFile: jest.fn(),
  getDownloadUrl: jest.fn(),
  deleteFile: jest.fn(),
  copyFile: jest.fn(),
};

describe('ProjectService', () => {
  let service: ProjectService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectService,
        {
          provide: getRepositoryToken(Project),
          useValue: mockProjectRepo,
        },
        {
          provide: getRepositoryToken(Polygon),
          useValue: mockPolygonRepo,
        },
        {
          provide: getRepositoryToken(LandPlot),
          useValue: mockLandPlotRepo,
        },
        {
          provide: getRepositoryToken(MapView),
          useValue: mockMapViewRepo,
        },
        {
          provide: getRepositoryToken(ProjectMembers),
          useValue: mockMembersRepo,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepo,
        },
        {
          provide: getRepositoryToken(LayerFolder),
          useValue: mockLayerFolderRepo,
        },
        {
          provide: getRepositoryToken(LayerObject),
          useValue: mockLayerObjectRepo,
        },
        {
          provide: getRepositoryToken(Comment),
          useValue: mockCommentRepo,
        },
        {
          provide: getRepositoryToken(Event),
          useValue: mockEventRepo,
        },
        {
          provide: getRepositoryToken(TeamProject),
          useValue: mockTeamProjectRepo,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: S3StorageService,
          useValue: mockS3Service,
        },
      ],
    }).compile();

    service = module.get<ProjectService>(ProjectService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ==================== checkProjectAccess ====================

  describe('checkProjectAccess', () => {
    const projectId = 1;
    const userId = 5;

    const createProject = (overrides = {}) => ({
      id: projectId,
      owner_id: 10,
      ...overrides,
    });

    const createQueryBuilderChain = (result: any | null) => {
      const mockQb = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(result),
      };
      // First innerJoin for 'tp.team'
      // Second innerJoin for 't.members'
      mockTeamProjectRepo.createQueryBuilder.mockReturnValue(mockQb);
      return mockQb;
    };

    it('should allow owner access', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject({ owner_id: userId }));

      const result = await service['checkProjectAccess'](projectId, userId);

      expect(result).toBe(true);
      expect(mockMembersRepo.findOne).not.toHaveBeenCalled();
      expect(mockTeamProjectRepo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should allow direct membership with valid role', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject());
      mockMembersRepo.findOne.mockResolvedValue({
        projectId,
        userId,
        roleInProject: 'editor',
      });

      const result = await service['checkProjectAccess'](
        projectId,
        userId,
        ['admin', 'editor', 'viewer'],
      );

      expect(result).toBe(true);
      expect(mockMembersRepo.findOne).toHaveBeenCalledWith({
        where: { projectId, userId },
      });
    });

    it('should deny direct membership with invalid role', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject());
      mockMembersRepo.findOne.mockResolvedValue({
        projectId,
        userId,
        roleInProject: 'viewer',
      });
      // Falls through to team check which returns null → ForbiddenException
      createQueryBuilderChain(null);

      await expect(
        service['checkProjectAccess'](projectId, userId, ['admin', 'editor']),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow team access when user is in a team for the project', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject());
      mockMembersRepo.findOne.mockResolvedValue(null);
      createQueryBuilderChain({ id: 1 });

      const result = await service['checkProjectAccess'](
        projectId,
        userId,
        ['admin', 'editor', 'viewer'],
      );

      expect(result).toBe(true);
      expect(mockTeamProjectRepo.createQueryBuilder).toHaveBeenCalled();
    });

    it('should deny access when no owner, no membership, and no team access', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject());
      mockMembersRepo.findOne.mockResolvedValue(null);
      createQueryBuilderChain(null);

      await expect(
        service['checkProjectAccess'](projectId, userId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when project does not exist', async () => {
      mockProjectRepo.findOne.mockResolvedValue(null);

      await expect(
        service['checkProjectAccess'](999, userId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should check team access only when no direct membership', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject());
      mockMembersRepo.findOne.mockResolvedValue(null);
      createQueryBuilderChain(null);

      await expect(
        service['checkProjectAccess'](projectId, userId),
      ).rejects.toThrow(ForbiddenException);

      const qb = mockTeamProjectRepo.createQueryBuilder.mock.results[0].value;
      expect(qb.getOne).toHaveBeenCalled();
    });

    it('should use correct allowedRoles in team query', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject());
      mockMembersRepo.findOne.mockResolvedValue(null);
      createQueryBuilderChain(null);

      await expect(
        service['checkProjectAccess'](projectId, userId, ['admin']),
      ).rejects.toThrow(ForbiddenException);

      const qb = mockTeamProjectRepo.createQueryBuilder.mock.results[0].value;
      expect(qb.andWhere).toHaveBeenCalled();
    });

    it('should prioritize owner over membership check', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject({ owner_id: userId }));

      await service['checkProjectAccess'](projectId, userId);

      expect(mockMembersRepo.findOne).not.toHaveBeenCalled();
      expect(mockTeamProjectRepo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should prioritize membership over team check', async () => {
      mockProjectRepo.findOne.mockResolvedValue(createProject());
      mockMembersRepo.findOne.mockResolvedValue({
        projectId,
        userId,
        roleInProject: 'editor',
      });

      await service['checkProjectAccess'](projectId, userId, ['editor']);

      expect(mockTeamProjectRepo.createQueryBuilder).not.toHaveBeenCalled();
    });
  });

  // ==================== Document operations (static mocks) ====================

  describe('uploadDocument', () => {
    it('should upload a document after checking access', async () => {
      const projectId = 1;
      const userId = 5;
      const dto = {
        name: 'plan.pdf',
        type: 1,
        filePath: 'http://s3/bucket/projects/1/documents/abc.pdf',
        fileSize: 102400,
        mimeType: 'application/pdf',
        description: 'План участка',
      };

      mockProjectRepo.findOne.mockResolvedValue({
        id: projectId,
        owner_id: userId,
      });
      mockDocumentSave.mockResolvedValue({ id: 1, ...dto });

      const result = await service.uploadDocument(projectId, dto, userId);

      expect(result).toBeDefined();
      expect(result.name).toBe('plan.pdf');
    });
  });

  describe('getDocumentById', () => {
    it('should throw NotFoundException when document not found', async () => {
      mockDocumentFindOne.mockResolvedValue(null);

      await expect(service.getDocumentById(999, 1)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteDocument', () => {
    it('should throw NotFoundException when document not found', async () => {
      mockDocumentFindOne.mockResolvedValue(null);

      await expect(service.deleteDocument(999, 1)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
