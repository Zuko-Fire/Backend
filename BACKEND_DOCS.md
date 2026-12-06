# SA (Surveyor's Assistant) — Backend Documentation

> **Цель:** Полная документация бэкенда для передачи другому AI/разработчику.
> **Версия:** 1.0 | **Дата:** 2026-11-22

---

## 1. Общая информация

| Параметр | Значение |
|----------|----------|
| **Название** | SA (Surveyor's Assistant) — Система для кадастровых инженеров |
| **Фреймворк** | NestJS v11 (TypeScript, Node.js 22) |
| **База данных** | PostgreSQL 16 + PostGIS 3.4 |
| **ORM** | TypeORM v0.3.28 |
| **Кэш** | Redis 7 (не используется активно, но настроен в docker-compose) |
| **Auth** | JWT (access + refresh tokens) + Passport.js |
| **API Docs** | Swagger/OpenAPI — `http://localhost:4000/api` |
| **Порт** | 4000 (по умолчанию) |

### 1.1 Стек зависимостей

```
NestJS Core, Config, TypeORM, JWT, Passport (local + jwt)
class-validator, class-transformer
bcrypt (хеширование паролей)
cookie-parser
pg (PostgreSQL driver)
TypeORM + PostGIS (геометрические запросы)
```

---

## 2. Структура проекта

```
Backend/
├── src/
│   ├── main.ts                          # Точка входа, Swagger, глобальные фильтры
│   ├── app.module.ts                    # Корневой модуль
│   ├── app.controller.ts                # Root endpoint (/)
│   ├── app.service.ts
│   ├── seed.ts                          # Seed-скрипт
│   ├── common/                          # Глобальные утилиты
│   │   ├── constants/index.ts           # Константы (pagination, JWT, roles, DB columns)
│   │   ├── decorators/
│   │   │   ├── auth/
│   │   │   │   ├── roles.decorator.ts   # @Roles('admin', 'super_admin')
│   │   │   │   └── user.decorator.ts    # @User(), @CurrentUser()
│   │   │   └── geography/
│   │   │       └── geography.decorator.ts  # @GeographyColumn() — PostGIS geometry
│   │   ├── filters/
│   │   │   └── all-exceptions.filter.ts # Глобальный фильтр исключений
│   │   ├── guards/
│   │   │   └── auth/
│   │   │       ├── jwt-auth.guard.ts    # AuthGuard('jwt')
│   │   │       ├── local-auth.guard.ts  # AuthGuard('local')
│   │   │       └── roles.guard.ts       # Проверка ролей пользователя
│   │   ├── pipes/
│   │   │   └── body-validation.pipe.ts  # Валидация только body DTO
│   │   ├── utils/
│   │   │   ├── pagination.ts            # paginate(), normalizePagination()
│   │   │   ├── sanitize.ts              # sanitizeUser(), sanitizeOwner(), sanitizeMemberUser()
│   │   │   └── is-dev.ts               # isDev(configService)
│   │   └── entities/                    # Общие сущности (если есть)
│   │   └── types/                       # Общие типы
│   ├── modules/
│   │   ├── auth/                        # Аутентификация
│   │   ├── users/                       # Пользователи и роли
│   │   ├── project/                     # Проекты, полигоны, участки, слои, документы
│   │   │   ├── nspd/                    # Интеграция с НСПД (nspd.gov.ru)
│   │   │   │   ├── nspd.client.service.ts
│   │   │   │   ├── nspd.search.service.ts
│   │   │   │   ├── nspd.tab.service.ts
│   │   │   │   ├── nspd.types.ts        # ~1568 строк типов
│   │   │   │   └── nspd.errors.ts
│   │   │   ├── nspd.controller.ts       # Контроллер НСПД
│   │   │   ├── nspd.service.ts          # Сервис НСПД (WMS, кэш)
│   │   │   ├── project.controller.ts    # Главный контроллер (1158 строк!)
│   │   │   ├── project.service.ts       # Бизнес-логика (1439 строк!)
│   │   │   ├── project.module.ts
│   │   │   ├── project.spec.ts
│   │   │   └── dto/                     # DTO для проектов
│   │   ├── reference-data/              # Справочники (категории, ВРИ, точность)
│   │   └── ai/                          # AI-модуль (заглушки/TBD)
│   ├── data-source.ts                   # TypeORM DataSource
│   └── migrations/                      # Миграции БД
├── docker-compose.yml                   # Docker: PostGIS, Redis, PGAdmin, Backend
├── Dockerfile                           # Сборка контейнера
├── env.example                          # Пример .env
├── nest-cli.json
├── package.json
├── tsconfig.json
└── .env                                 # Переменные окружения
```

---

## 3. Инициализация (main.ts)

```typescript
// main.ts — порядок инициализации:
1. NestFactory.create(AppModule)
2. app.enableCors()                         // CORS включён
3. Swagger (DocumentBuilder + SwaggerModule) — доступен на /api
4. app.useGlobalFilters(new AllExceptionsFilter())
5. app.useGlobalInterceptors(new ClassSerializerInterceptor(...))
6. app.use(cookieParser())                  // Парсинг cookies
7. app.useGlobalPipes(new BodyValidationPipe())  // Валидация body DTO
8. app.listen(4000, '0.0.0.0')
```

### 3.1 Swagger / OpenAPI

- URL: `http://localhost:4000/api`
- Тег: "Projects" — Управление проектами
- Тег: "Polygons" — Геометрия и полигоны (PostGIS)
- Тег: "LandPlots" — Земельные участки
- Тег: "Project Members" — Участники проектов
- Тег: "NSPD" — Национальная Система Пространственных Данных
- Тег: "AI Module" — AI-инструменты
- Тег: "Reference Data" — Справочные данные
- **Auth:** Bearer JWT (field: `access-token`)

---

## 4. Конфигурация (.env)

### 4.1 Обязательные переменные

```env
# Database
DB_HOST=
DB_PORT=5432
DB_USERNAME=
DB_PASSWORD=
DB_DATABASE=

# JWT
JWT_SECRET=

# Cookie
COOKIE_DOMAIN=

# NSPD (опционально)
NSPD_BASE_URL=https://nspd.gov.ru/api/aeggis/v3
NSPD_CACHE_TTL_MS=3600000

# Optional
NODE_ENV=development
PORT=4000
```

### 4.2 Docker Compose переменные

```env
POSTGRES_USER=
POSTGRES_PASSWORD=
POSTGRES_DB=
POSTGRES_HOST=
POSTGRES_PORT=5432
POSTGIS_IMAGE=postgis/postgis:16-3.4

REDIS_HOST=
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_IMAGE=redis:7-alpine

PGADMIN_DEFAULT_EMAIL=
PGADMIN_DEFAULT_PASSWORD=
PGADMIN_PORT=5050

BACKEND_PORT=4000
```

### 4.3 TypeORM Config (app.module.ts)

- **Type:** `postgres`
- **autoLoadEntities:** `true`
- **synchronize:** `false` (migrations only)
- **migrationsRun:** `false`
- **logging:** `true` в development, `false` в production
- **entities:** `dist/**/*.entity{.ts,.js}`
- **migrations:** `dist/migrations/*{.ts,.js}`
