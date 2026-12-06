import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { MulterModuleOptions } from '@nestjs/platform-express';
import multer from 'multer';

/**
 * Конфигурация multer для загрузки файлов
 */
export function multerOptions(
  limits?: { fileSize?: number },
  fileFilter?: (
    req: any,
    file: any,
    cb: (error: Error | null, accept: boolean) => void,
  ) => void,
): MulterModuleOptions {
  return {
    fileFilter: (req, file: any, cb) => {
      if (fileFilter) {
        fileFilter(req, file, cb);
      } else {
        // Разрешаем только документы и фото
        const allowedMimeTypes = [
          // Документы
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'text/plain',
          // Фото
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'image/svg+xml',
        ];

        if (!allowedMimeTypes.includes(file.mimetype)) {
          cb(
            new BadRequestException(
              'Недопустимый тип файла. Допустимы: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, JPG, PNG, GIF, WEBP, SVG',
            ),
            false,
          );
          return;
        }
      }
      cb(null, true);
    },
    storage: multer.memoryStorage(),
    limits: {
      fileSize: limits?.fileSize || 50 * 1024 * 1024, // 50 MB
      ...limits,
    },
  };
}

/**
 * Фильтр по типу файлов (документы)
 */
export const documentFileFilter = (
  req: any,
  file: Express.Multer.File,
  cb: (error: Error | null, accept: boolean) => void,
) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
  ];

  if (!allowedTypes.includes(file.mimetype)) {
    cb(
      new BadRequestException('Допустимы только документы: PDF, DOC, DOCX, XLS, XLSX, TXT'),
      false,
    );
    return;
  }
  cb(null, true);
};

/**
 * Фильтр по типу файлов (фото)
 */
export const photoFileFilter = (
  req: any,
  file: Express.Multer.File,
  cb: (error: Error | null, accept: boolean) => void,
) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

  if (!allowedTypes.includes(file.mimetype)) {
    cb(
      new BadRequestException('Допустимы только фото: JPG, PNG, GIF, WEBP'),
      false,
    );
    return;
  }
  cb(null, true);
};
