import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  CopyObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

export interface S3FileResult {
  key: string;
  url: string;
  fileName: string;
  size: number;
  mimeType: string;
}

@Injectable()
export class S3StorageService {
  private s3: S3Client;
  private bucket: string;
  private endpoint: string;
  private region: string;
  private usePathStyle: boolean;
  private baseUrl: string;

  constructor(private configService: ConfigService) {
    this.region = this.configService.get<string>('S3_REGION') || 'ru-central-1';
    this.endpoint = this.configService.get<string>('S3_ENDPOINT') || '';
    this.bucket = this.configService.get<string>('S3_BUCKET') || '';
    this.usePathStyle = this.configService.get<string>('S3_USE_PATH_STYLE') === 'true';
    this.baseUrl = this.configService.get<string>('S3_BASE_URL') || '';

    this.s3 = new S3Client({
      region: this.region,
      endpoint: this.endpoint || undefined,
      forcePathStyle: this.usePathStyle,
      credentials: {
        accessKeyId: this.configService.get<string>('S3_ACCESS_KEY') || '',
        secretAccessKey: this.configService.get<string>('S3_SECRET_KEY') || '',
      },
    });
  }

  /**
   * Загружает файл в S3 и возвращает метаданные
   */
  async uploadFile(
    file: Express.Multer.File,
    folder: string,
    customFileName?: string,
  ): Promise<S3FileResult> {
    if (!file?.buffer) {
      throw new BadRequestException('Файл не загружен');
    }
    if (!this.bucket) {
      throw new BadRequestException('S3 bucket не настроен');
    }

    const ext = this.getFileExtension(file.originalname);
    const fileName = customFileName || `${randomUUID()}.${ext}`;
    const key = `${folder}/${fileName}`;

    try {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          ContentLength: file.buffer.byteLength,
        }),
      );

      const url = this.generateUrl(key);

      return {
        key,
        url,
        fileName: file.originalname,
        size: file.buffer.byteLength,
        mimeType: file.mimetype,
      };
    } catch (error) {
      console.error('S3 upload error:', error);
      throw new BadRequestException(`Ошибка загрузки файла: ${error.message}`);
    }
  }

  /**
   * Загружает несколько файлов в S3
   */
  async uploadFiles(
    files: Express.Multer.File[],
    folder: string,
  ): Promise<S3FileResult[]> {
    if (!files?.length) {
      throw new BadRequestException('Файлы не загружены');
    }

    const results = await Promise.all(
      files.map((file) => this.uploadFile(file, folder)),
    );
    return results;
  }

  /**
   * Генерирует presigned URL для скачивания файла
   */
  async getDownloadUrl(key: string, expiresIn = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    try {
      return await getSignedUrl(this.s3, command, { expiresIn });
    } catch (error) {
      console.error('S3 getSignedUrl error:', error);
      throw new BadRequestException(`Ошибка генерации URL: ${error.message}`);
    }
  }

  /**
   * Удаляет файл из S3
   */
  async deleteFile(key: string): Promise<void> {
    if (!key) {
      throw new BadRequestException('Key не указан');
    }

    try {
      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
    } catch (error) {
      console.error('S3 delete error:', error);
      throw new BadRequestException(`Ошибка удаления файла: ${error.message}`);
    }
  }

  /**
   * Копирует файл внутри S3
   */
  async copyFile(sourceKey: string, destinationKey: string): Promise<void> {
    try {
      await this.s3.send(
        new CopyObjectCommand({
          Bucket: this.bucket,
          Key: destinationKey,
          CopySource: `/${this.bucket}/${sourceKey}`,
        }),
      );
    } catch (error) {
      console.error('S3 copy error:', error);
      throw new BadRequestException(`Ошибка копирования файла: ${error.message}`);
    }
  }

  /**
   * Генерирует публичный URL для файла
   */
  private generateUrl(key: string): string {
    if (this.baseUrl) {
      return `${this.baseUrl}/${key}`;
    }
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }

  /**
   * Извлекает расширение файла
   */
  private getFileExtension(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase() || 'bin';
    return ext;
  }
}
