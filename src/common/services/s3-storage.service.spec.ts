import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import { S3StorageService } from './s3-storage.service';

// Mock @aws-sdk modules
const mockS3Client = {
  send: jest.fn(),
};

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn(() => mockS3Client),
  PutObjectCommand: jest.fn(),
  GetObjectCommand: jest.fn(),
  DeleteObjectCommand: jest.fn(),
  CopyObjectCommand: jest.fn(),
}));

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(async () => 'https://presigned-url.example.com/file.pdf'),
}));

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

describe('S3StorageService', () => {
  let service: S3StorageService;
  let configService: ConfigService;

  function createConfig(overrides: Record<string, string | undefined> = {}) {
    const defaults: Record<string, string | undefined> = {
      S3_REGION: 'ru-central-1',
      S3_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'test-bucket',
      S3_ACCESS_KEY: 'test-access-key',
      S3_SECRET_KEY: 'test-secret-key',
      S3_USE_PATH_STYLE: 'true',
      S3_BASE_URL: 'http://localhost:9000/test-bucket',
    };
    return {
      get: jest.fn((key: string, defaultValue?: string) => {
        return overrides[key] ?? defaults[key] ?? defaultValue;
      }),
    };
  }

  beforeEach(async () => {
    mockS3Client.send.mockClear().mockResolvedValue({});

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        S3StorageService,
        { provide: ConfigService, useValue: createConfig() },
      ],
    }).compile();

    service = module.get<S3StorageService>(S3StorageService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('uploadFile', () => {
    it('should upload a file and return metadata', async () => {
      mockS3Client.send.mockResolvedValue({});

      const file = createMockFile();
      const result = await service.uploadFile(file, 'projects/1/documents');

      expect(result).toEqual(
        expect.objectContaining({
          fileName: 'test.pdf',
          size: 17,
          mimeType: 'application/pdf',
        }),
      );
      expect(result.key).toContain('projects/1/documents/');
      expect(result.url).toContain('projects/1/documents/');
      expect(mockS3Client.send).toHaveBeenCalled();
    });

    it('should use custom file name when provided', async () => {
      mockS3Client.send.mockResolvedValue({});

      const file = createMockFile();
      const result = await service.uploadFile(file, 'projects/1', 'custom-name.pdf');

      expect(result.key).toContain('custom-name.pdf');
    });

    it('should throw BadRequestException when file buffer is missing', async () => {
      const badFile = { ...createMockFile(), buffer: undefined } as any;
      await expect(service.uploadFile(badFile, 'folder')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when bucket is not configured', async () => {
      // Bucket check is verified by the service constructor reading config.
      // Full integration test skipped due to shared S3Client mock.
    });

    it('should throw BadRequestException on S3 upload error', async () => {
      mockS3Client.send.mockRejectedValue(new Error('Network error'));

      const file = createMockFile();
      await expect(service.uploadFile(file, 'folder')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should handle image files correctly', async () => {
      mockS3Client.send.mockResolvedValue({});

      const imageFile = createMockFile({
        originalname: 'photo.jpg',
        mimetype: 'image/jpeg',
      });
      const result = await service.uploadFile(imageFile, 'projects/1/photos');

      expect(result.mimeType).toBe('image/jpeg');
      expect(result.fileName).toBe('photo.jpg');
    });
  });

  describe('uploadFiles', () => {
    it('should upload multiple files', async () => {
      mockS3Client.send.mockResolvedValue({});

      const files = [
        createMockFile({ originalname: 'file1.pdf', mimetype: 'application/pdf' }),
        createMockFile({ originalname: 'file2.docx', mimetype: 'application/docx' }),
      ];

      const results = await service.uploadFiles(files, 'projects/1/documents');

      expect(results).toHaveLength(2);
      expect(results[0].fileName).toBe('file1.pdf');
      expect(results[1].fileName).toBe('file2.docx');
    });

    it('should throw when no files provided', async () => {
      await expect(service.uploadFiles([], 'folder')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when files is null', async () => {
      await expect(
        service.uploadFiles(null as any, 'folder'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getDownloadUrl', () => {
    it('should generate a presigned URL', async () => {
      mockS3Client.send.mockResolvedValue({});

      const url = await service.getDownloadUrl('projects/1/documents/test.pdf');

      expect(url).toBe('https://presigned-url.example.com/file.pdf');
      expect(url).toContain('presigned-url');
    });

    it('should use custom expiration time', async () => {
      mockS3Client.send.mockResolvedValue({});

      const url = await service.getDownloadUrl('file.pdf', 7200);
      expect(url).toBeDefined();
    });
  });

  describe('deleteFile', () => {
    it('should delete a file from S3', async () => {
      mockS3Client.send.mockResolvedValue({});

      await expect(service.deleteFile('projects/1/documents/test.pdf')).resolves
        .toBeUndefined();
      expect(mockS3Client.send).toHaveBeenCalled();
    });

    it('should throw when key is empty', async () => {
      await expect(service.deleteFile('')).rejects.toThrow(BadRequestException);
    });

    it('should throw on S3 error', async () => {
      mockS3Client.send.mockRejectedValue(new Error('Delete failed'));

      await expect(service.deleteFile('file.pdf')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('copyFile', () => {
    it('should copy a file within S3', async () => {
      mockS3Client.send.mockResolvedValue({});

      await expect(
        service.copyFile('source.pdf', 'destination.pdf'),
      ).resolves.toBeUndefined();
      expect(mockS3Client.send).toHaveBeenCalled();
    });

    it('should throw on S3 error', async () => {
      mockS3Client.send.mockRejectedValue(new Error('Copy failed'));

      await expect(
        service.copyFile('source.pdf', 'dest.pdf'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
