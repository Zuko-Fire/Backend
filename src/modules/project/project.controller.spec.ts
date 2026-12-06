import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, HttpStatus } from '@nestjs/common';
import { ProjectController } from './project.controller';
import { ProjectService } from './project.service';
import { S3StorageService } from 'src/common/services/s3-storage.service';
import { DocumentType } from './entities/document.entity';

const mockProjectService = {
  findAllProjects: jest.fn(),
  findAccessibleProjects: jest.fn(),
  findOwnedProjects: jest.fn(),
  findMemberProjects: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  findPolygons: jest.fn(),
  createPolygon: jest.fn(),
  findPolygon: jest.fn(),
  updatePolygon: jest.fn(),
  removePolygon: jest.fn(),
  findPolygonsNearPoint: jest.fn(),
  findPolygonsInArea: jest.fn(),
  findLandPlots: jest.fn(),
  createLandPlot: jest.fn(),
  findLandPlot: jest.fn(),
  updateLandPlot: jest.fn(),
  findMembers: jest.fn(),
  addMember: jest.fn(),
  removeMember: jest.fn(),
  findMapViews: jest.fn(),
  saveMapView: jest.fn(),
  updateProjectStatus: jest.fn(),
  saveProjectCopy: jest.fn(),
  uploadDocument: jest.fn(),
  uploadFileToProject: jest.fn(),
  getProjectDocuments: jest.fn(),
  getDocumentById: jest.fn(),
  deleteDocument: jest.fn(),
  getLayerFolders: jest.fn(),
  createLayerFolder: jest.fn(),
  updateLayerFolder: jest.fn(),
  removeLayerFolder: jest.fn(),
  getComments: jest.fn(),
  createComment: jest.fn(),
  updateComment: jest.fn(),
  removeComment: jest.fn(),
  getEvents: jest.fn(),
  createEvent: jest.fn(),
  updateEvent: jest.fn(),
  removeEvent: jest.fn(),
  getLayerObjects: jest.fn(),
  createLayerObject: jest.fn(),
  updateLayerObject: jest.fn(),
  removeLayerObject: jest.fn(),
  getProjectLayerObjects: jest.fn(),
  findNearestPolygons: jest.fn(),
  checkPolygonIntersections: jest.fn(),
};

const mockS3Service = {
  uploadFile: jest.fn(),
  uploadFiles: jest.fn(),
  getDownloadUrl: jest.fn(),
  deleteFile: jest.fn(),
  copyFile: jest.fn(),
};

const createMockFile = (overrides = {}): Express.Multer.File => ({
  buffer: Buffer.from('test file content'),
  originalname: 'test.pdf',
  mimetype: 'application/pdf',
  size: 17,
  fieldname: 'file',
  filename: 'test.pdf',
  destination: '',
  path: '',
  ...overrides,
});

describe('ProjectController', () => {
  let controller: ProjectController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProjectController],
      providers: [
        {
          provide: ProjectService,
          useValue: mockProjectService,
        },
        {
          provide: S3StorageService,
          useValue: mockS3Service,
        },
      ],
    }).compile();

    controller = module.get<ProjectController>(ProjectController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ==================== S3 File Upload Endpoints ====================

  describe('uploadDocumentFile', () => {
    it('should upload a document file and return result with s3Key', async () => {
      const projectId = 1;
      const file = createMockFile({ originalname: 'plan.pdf', mimetype: 'application/pdf' });
      const user = { id: 5, name: 'Admin', email: 'admin@test.com' };
      const result = {
        id: 1,
        name: 'plan.pdf',
        filePath: 'http://localhost:9000/sa-storage/projects/1/documents/abc-uuid.pdf',
        s3Key: 'projects/1/documents/abc-uuid.pdf',
      };

      mockProjectService.uploadFileToProject.mockResolvedValue(result);

      const response = await controller.uploadDocumentFile(
        projectId,
        file as any,
        { description: 'План участка' },
        user as any,
      );

      expect(mockProjectService.uploadFileToProject).toHaveBeenCalledWith(
        projectId,
        expect.objectContaining({ originalname: 'plan.pdf' }),
        DocumentType.OTHER,
        5,
        undefined,
        'План участка',
      );
      expect(response).toEqual(result);
    });

    it('should use file.originalname when dto.name is not provided', async () => {
      const projectId = 1;
      const file = createMockFile({ originalname: 'report.docx' });
      const user = { id: 5, name: 'Admin', email: 'admin@test.com' };
      const result = {
        id: 1,
        name: 'report.docx',
        filePath: 'http://localhost:9000/sa-storage/projects/1/documents/report.docx',
        s3Key: 'projects/1/documents/report.docx',
      };

      mockProjectService.uploadFileToProject.mockResolvedValue(result);

      const response = await controller.uploadDocumentFile(
        projectId,
        file as any,
        {},
        user as any,
      );

      expect(mockProjectService.uploadFileToProject).toHaveBeenCalledWith(
        projectId,
        expect.anything(),
        DocumentType.OTHER,
        5,
        undefined,
        undefined,
      );
      expect(response.name).toBe('report.docx');
    });
  });

  describe('uploadPhoto', () => {
    it('should upload a photo file with PHOTO type', async () => {
      const projectId = 1;
      const file = createMockFile({
        originalname: 'site-photo.jpg',
        mimetype: 'image/jpeg',
      });
      const user = { id: 5, name: 'Admin', email: 'admin@test.com' };
      const result = {
        id: 1,
        name: 'site-photo.jpg',
        filePath: 'http://localhost:9000/sa-storage/projects/1/photos/site-photo.jpg',
        type: DocumentType.PHOTO,
        s3Key: 'projects/1/photos/site-photo.jpg',
      };

      mockProjectService.uploadFileToProject.mockResolvedValue(result);

      const response = await controller.uploadPhoto(
        projectId,
        file as any,
        {},
        user as any,
      );

      expect(mockProjectService.uploadFileToProject).toHaveBeenCalledWith(
        projectId,
        expect.objectContaining({ mimetype: 'image/jpeg' }),
        DocumentType.PHOTO,
        5,
        undefined,
        undefined,
      );
      expect(response.type).toBe(DocumentType.PHOTO);
    });

    it('should upload WEBP photos', async () => {
      const projectId = 1;
      const file = createMockFile({
        originalname: 'drone.webp',
        mimetype: 'image/webp',
      });
      const user = { id: 5, name: 'Admin', email: 'admin@test.com' };
      const result = {
        id: 1,
        name: 'drone.webp',
        filePath: 'http://localhost:9000/sa-storage/projects/1/photos/drone.webp',
        s3Key: 'projects/1/photos/drone.webp',
      };

      mockProjectService.uploadFileToProject.mockResolvedValue(result);

      const response = await controller.uploadPhoto(
        projectId,
        file as any,
        {},
        user as any,
      );

      expect(response.name).toBe('drone.webp');
    });
  });

  describe('getDownloadUrl', () => {
    it('should return presigned URL for document download', async () => {
      const documentId = 1;
      const user = { id: 5, name: 'User', email: 'user@test.com' };
      const document = {
        id: documentId,
        name: 'plan.pdf',
        filePath: 'http://localhost:9000/sa-storage/projects/1/documents/abc-uuid.pdf',
      };
      const presignedUrl =
        'https://sa-storage.s3.ru-central-1.amazonaws.com/projects/1/documents/abc-uuid.pdf?X-Amz-Signature=xyz';

      mockProjectService.getDocumentById.mockResolvedValue(document);
      mockS3Service.getDownloadUrl.mockResolvedValue(presignedUrl);

      const result = await controller.getDownloadUrl(documentId, user as any);

      expect(result).toEqual({
        url: presignedUrl,
        fileName: 'plan.pdf',
      });
      expect(mockProjectService.getDocumentById).toHaveBeenCalledWith(
        documentId,
        5,
      );
      // filePath: http://localhost:9000/sa-storage/projects/1/documents/abc-uuid.pdf
      // split('/').slice(3) = ['sa-storage', 'projects', '1', 'documents', 'abc-uuid.pdf']
      // join('/') = 'sa-storage/projects/1/documents/abc-uuid.pdf'
      expect(mockS3Service.getDownloadUrl).toHaveBeenCalledWith(
        'sa-storage/projects/1/documents/abc-uuid.pdf',
        3600,
      );
    });

    it('should extract correct S3 key from filePath', async () => {
      const documentId = 1;
      const user = { id: 5, name: 'User', email: 'user@test.com' };
      const document = {
        id: documentId,
        name: 'deep-nested.pdf',
        filePath:
          'http://localhost:9000/sa-storage/projects/10/documents/subfolder/deep-nested.pdf',
      };
      const presignedUrl = 'https://presigned-url.example.com';

      mockProjectService.getDocumentById.mockResolvedValue(document);
      mockS3Service.getDownloadUrl.mockResolvedValue(presignedUrl);

      await controller.getDownloadUrl(documentId, user as any);

      // split('/').slice(3) = ['sa-storage', 'projects', '10', 'documents', 'subfolder', 'deep-nested.pdf']
      expect(mockS3Service.getDownloadUrl).toHaveBeenCalledWith(
        'sa-storage/projects/10/documents/subfolder/deep-nested.pdf',
        3600,
      );
    });

    it('should throw BadRequestException when document not found', async () => {
      const documentId = 999;
      const user = { id: 5, name: 'User', email: 'user@test.com' };

      mockProjectService.getDocumentById.mockResolvedValue(null);

      await expect(
        controller.getDownloadUrl(documentId, user as any),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteDocumentFile', () => {
    it('should delete file from S3 and remove from DB', async () => {
      const documentId = 1;
      const user = { id: 5, name: 'SuperAdmin', email: 'super@test.com' };
      const document = {
        id: documentId,
        name: 'old-plan.pdf',
        filePath: 'http://localhost:9000/sa-storage/projects/1/documents/old-uuid.pdf',
      };

      mockProjectService.getDocumentById.mockResolvedValue(document);
      mockS3Service.deleteFile.mockResolvedValue(undefined);
      mockProjectService.deleteDocument.mockResolvedValue(undefined);

      await controller.deleteDocumentFile(documentId, user as any);

      // filePath: http://localhost:9000/sa-storage/projects/1/documents/old-uuid.pdf
      // split('/').slice(3) = ['sa-storage', 'projects', '1', 'documents', 'old-uuid.pdf']
      expect(mockS3Service.deleteFile).toHaveBeenCalledWith(
        'sa-storage/projects/1/documents/old-uuid.pdf',
      );
      expect(mockProjectService.deleteDocument).toHaveBeenCalledWith(
        documentId,
        5,
      );
    });

    it('should throw BadRequestException when document not found', async () => {
      const documentId = 999;
      const user = { id: 5, name: 'SuperAdmin', email: 'super@test.com' };

      mockProjectService.getDocumentById.mockResolvedValue(null);

      await expect(
        controller.deleteDocumentFile(documentId, user as any),
      ).rejects.toThrow(BadRequestException);

      expect(mockS3Service.deleteFile).not.toHaveBeenCalled();
      expect(mockProjectService.deleteDocument).not.toHaveBeenCalled();
    });
  });
});
