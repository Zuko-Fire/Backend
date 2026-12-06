// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProjectModule } from './modules/project/project.module';
import { ReferenceDataModule } from './modules/reference-data/reference-data.module';
import { AiModule } from './modules/ai/ai.module';
import { TeamsModule } from './modules/teams/teams.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { S3StorageService } from './common/services/s3-storage.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      ignoreEnvFile: process.env.NODE_ENV === 'production',
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const nodeEnv = configService.get<string>('NODE_ENV', 'development');

        const config = {
          type: 'postgres' as const,
          host: configService.get<string>('DB_HOST'),
          port: +configService.get<number>('DB_PORT', 5432),
          username: configService.get<string>('DB_USERNAME'),
          password: configService.get<string>('DB_PASSWORD'),
          database: configService.get<string>('DB_DATABASE'),
          entities: ['dist/**/*.entity{.ts,.js}'],
          migrations: ['dist/migrations/*{.ts,.js}'],
          migrationsRun: false,
          synchronize: false,
          autoLoadEntities: true, // ← Добавлено
          logging: nodeEnv === 'development',
          // Опционально: SSL для production
          ssl: false,
          extra: {
            ssl: false, // Дополнительная защита для драйвера pg
          },
        };

        // Валидация обязательных переменных
        const required = [
          'DB_HOST',
          'DB_USERNAME',
          'DB_PASSWORD',
          'DB_DATABASE',
        ];
        for (const key of required) {
          if (!configService.get(key)) {
            throw new Error(`❌ Missing env variable: ${key}`);
          }
        }

        // Логирование только в dev
        if (nodeEnv === 'development') {
          console.log('🔗 TypeORM Config:', {
            host: config.host,
            port: config.port,
            database: config.database,
            entities: config.entities,
            migrations: config.migrations,
          });
        }

        return config;
      },
    }),

    AuthModule,
    UsersModule,
    ProjectModule,
    ReferenceDataModule,
    AiModule,
    TeamsModule,
  ],
  controllers: [AppController],
  providers: [AppService, S3StorageService],
})
export class AppModule {}
