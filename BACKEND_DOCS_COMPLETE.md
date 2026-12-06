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
---

## 5. Auth Module (Аутентификация)

### 5.1 Структура

```
src/modules/auth/
├── auth.module.ts          # Импорты: UsersModule, PassportModule, JwtModule, TypeOrmModule(RefreshToken)
├── auth.controller.ts      # Контроллер auth
├── auth.service.ts         # Бизнес-логика auth
├── dto/
│   ├── LoginDto.ts         # email + password (min 6)
│   ├── RegisterDto.ts      # email + name + password (min 6)
│   ├── RefreshDto.ts       # refresh_token string
│   └── ResponseRegisterDto.ts  # Response user + access_token
├── entities/
│   └── refresh-token.entity.ts  # RefreshToken
└── strategies/
    ├── local.strategy.ts   # PassportLocal (usernameField: 'email')
    └── jwt.strategy.ts     # PassportJWT (Bearer token)
```

### 5.2 JWT Configuration

```typescript
// auth.module.ts
JwtModule.registerAsync({
  global: true,
  secret: configService.get('JWT_SECRET') || 'default_secret',
  signOptions: { expiresIn: '1h' },  // Access token expires in 1 hour
})
```

### 5.3 DTOs

#### LoginDto
| Field | Type | Validators |
|-------|------|------------|
| email | string | `@IsEmail()` |
| password | string | `@IsString()`, `@MinLength(6)` |

#### RegisterDto
| Field | Type | Validators |
|-------|------|------------|
| email | string \| undefined | `@IsEmail()` |
| name | string \| undefined | `@IsString()`, `@IsNotEmpty()` |
| password | string \| undefined | `@MinLength(6)` |

#### RefreshDto
| Field | Type | Validators |
|-------|------|------------|
| refresh_token | string \| undefined | `@IsString()` |

#### UserDto (Response)
| Field | Type |
|-------|------|
| id | number |
| email | string |
| name | string |
| isActive | boolean |
| roles | string[] \| null |
| avatar | string \| null |
| createdAt | Date |
| updatedAt | Date |

### 5.4 RefreshToken Entity

```typescript
@Entity('refresh_tokens')
class RefreshToken {
  id: number                    // PK, auto-generated
  token: string                 // UNIQUE
  userId: number                // FK -> users.id
  expiresAt: Date
  revoked: boolean              // DEFAULT false
  createdAt: Date               // Auto
  user: User                    // ManyToOne, CASCADE delete
}
```

### 5.5 AuthService — Ключевые методы

```typescript
// validateUser(email, password) => UserDto | null
//   - Находит пользователя по email
//   - Сравнивает пароль через bcrypt.compare()
//   - Возвращает user без поля password

// login(user, res) => { access_token, user }
//   - Генерирует access_token (1h)
//   - Генерирует refresh_token (7d)
//   - Сохраняет refresh_token в БД через raw SQL upsert
//   - Устанавливает httpOnly cookie

// register(dto, res) => { access_token, user }
//   - Проверяет, что email не занят
//   - Хеширует пароль через bcrypt (salt rounds: 10)
//   - Создаёт пользователя
//   - Вызывает login()

// refreshToken(req, res) => { access_token }
//   - Парсит refresh token из cookie
//   - Верифицирует JWT
//   - Проверяет токен в БД (существует, не отозван, не истёк)
//   - Озывает старый токен (revoked = true)
//   - Генерирует новую пару токенов
//   - Устанавливает новый refresh cookie
```

### 5.6 Cookie Configuration

```typescript
// constants/index.ts
COOKIE_NAME = 'refreshtoken'
COOKIE_CONFIG = {
  HTTP_ONLY: true,
  SECURE_PROD: true,          // true в production, false в dev
  SAMESITE_PROD: 'strict',    // 'lax' в dev
  SAMESITE_DEV: 'lax',
}
```

Cookie settings:
- `httpOnly: true` — недоступен из JavaScript
- `secure: true` в production — только HTTPS
- `sameSite: 'strict'` в production — CSRF protection
- `domain: COOKIE_DOMAIN` — из .env
- `expires: 7 days`

### 5.7 Strategies

#### LocalStrategy (для login)
```typescript
// Использует usernameField: 'email'
// Вызывает authService.validateUser(email, password)
// Возвращает user или бросает UnauthorizedException
```

#### JwtStrategy (для protected routes)
```typescript
// Извлекает токен из Authorization: Bearer <token>
// Верифицирует JWT через jwtService.verify()
// Извлекает sub (userId) из payload
// Загружает пользователя из БД
// Возвращает user без password
```

**JWT Payload:**
```json
{
  "sub": 1,           // user ID
  "name": "John Doe",
  "roles": ["viewer"],
  "iat": 1234567890,
  "exp": 1234571490   // +1 hour
}
```
---

## 6. Users Module

### 6.1 Структура

```
src/modules/users/
├── users.module.ts          # Импорты: TypeOrmModule(User, Permission, Role, RolePermissions, UserRoles)
├── users.controller.ts      # Контроллер users
├── users.service.ts         # Бизнес-логика
├── dto/
│   ├── UserDto.ts           # Response DTO
│   └── CreateUserDto.ts     # email + name + password + roles (optional)
└── entities/
    ├── user.entity.ts
    ├── role.entity.ts
    ├── permission.entity.ts
    ├── user-roles.entity.ts
    └── role-permissions.entity.ts
```

### 6.2 User Entity

```typescript
@Entity('users')
class User {
  id: number                    // PK, SERIAL
  email: string                 // UNIQUE, NOT NULL
  name: string                  // NOT NULL
  password: string              // NOT NULL, hashed (bcrypt), @Exclude()
  isActive: boolean             // DEFAULT true
  roles: string[] | null        // simple-array, nullable
  avatar: string | null
  createdAt: Date               // Auto
  updatedAt: Date               // Auto
  deletedAt: Date | null        // Soft delete

  // Relations
  refreshTokens: RefreshToken[] // OneToMany, @Exclude()
  userRoles: UserRoles[]        // OneToMany
  ownedProjects: Project[]      // OneToMany
  projectMemberships: ProjectMembers[] // OneToMany
  comments: Comment[]           // OneToMany
  events: Event[]               // OneToMany
}
```

**Hooks:**
- `@BeforeInsert() @BeforeUpdate() hashPassword()` — автоматический хешинг пароля через bcrypt (salt rounds: 10), пропускает если уже хеширован (`$2b$`)
- `comparePassword(plainPassword)` — сравнивает пароль через bcrypt.compare()

### 6.3 Role Entity

```typescript
@Entity('roles')
class Role {
  id: number
  name: string
  userRoles: UserRoles[]        // OneToMany
  rolePermissions: RolePermissions[] // OneToMany
}
```

### 6.4 Permission Entity

```typescript
@Entity('permissions')
class Permission {
  id: number
  name: string
  rolePermissions: RolePermissions[] // OneToMany
}
```

### 6.5 Junction Tables

#### UserRoles (user_id + role_id)
```typescript
@Entity('user_roles')
class UserRoles {
  user_id: number    // PK part 1, FK -> users.id
  role_id: number    // PK part 2, FK -> roles.id
  user: User
  role: Role
}
```

#### RolePermissions (role_id + permission_id)
```typescript
@Entity('role_permissions')
class RolePermissions {
  role_id: number         // PK part 1, FK -> roles.id
  permission_id: number   // PK part 2, FK -> permissions.id
  role: Role
  permission: Permission
}
```

### 6.6 UsersController

| Method | Path | Guards | Roles | Description |
|--------|------|--------|-------|-------------|
| GET | `/users/profile` | JwtAuthGuard | — | Получить профиль текущего пользователя |
| GET | `/users` | JwtAuthGuard + RolesGuard | admin, super_admin | Получить всех пользователей (paginated) |
| POST | `/users` | JwtAuthGuard + RolesGuard | admin, super_admin | Создать пользователя |

**Query params (GET /users):**
- `page` (number, default: 1)
- `limit` (number, default: 10)

**Response (paginated):**
```json
{
  "data": [...],
  "total": 50,
  "page": 1,
  "limit": 10,
  "totalPages": 5
}
```

### 6.7 UsersService — Ключевые методы

```typescript
// findByUsername(email) => User | null
// findByEmail() — aliases to findByUsername()

// validatePassword(user, password) => boolean
//   - Загружает user entity из БД
//   - Вызывает user.comparePassword(password)

// create(dto) => User
//   - Создаёт пользователя через repo.create()

// hashPassword(password) => string
//   - bcrypt.hash(password, salt) где salt = genSalt(10)

// findById(id) => UserDto | null
//   - Загружает user, исключает password

// createUser(dto) => UserDto
//   - Проверяет уникальность email
//   - Хеширует пароль
//   - Создаёт user с default roles: ['viewer']

// findAllUsers(page, limit) => Paginated<UserDto>
//   - findAndCount with soft-delete filter (deletedAt IS NULL)
//   - select only public fields
//   - paginate() wrapper
```

### 6.8 CreateUserDto

| Field | Type | Validators |
|-------|------|------------|
| email | string | `@IsEmail()` |
| name | string | `@IsString()` |
| password | string | `@MinLength(6)` |
| roles | string[] \| undefined | `@IsOptional()`, `@IsArray()`, `@IsString({each: true})` |

---

## 7. Guards & Decorators

### 7.1 Guards

#### JwtAuthGuard
```typescript
export class JwtAuthGuard extends AuthGuard('jwt') {}
```
- Извлекает Bearer token из заголовка `Authorization`
- Верифицирует JWT через JwtStrategy
- Если валиден — добавляет user к request

#### LocalAuthGuard
```typescript
export class LocalAuthGuard extends AuthGuard('local') {}
```
- Используется только для login
- Извлекает email/password из body
- Вызывает LocalStrategy

#### RolesGuard
```typescript
export class RolesGuard implements CanActivate {
  canActivate(context): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;
    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some(role => user.roles?.includes(role));
  }
}
```
- Проверяет metadata `roles`, установленную через `@Roles()` декоратор
- Проверяет, что хотя бы одна required role есть в `user.roles[]`

### 7.2 Decorators

#### @Roles(...roles: string[])
```typescript
// Устанавливает metadata 'roles' на handler или class
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);

// Использование:
@Roles('admin', 'super_admin')
@UseGuards(JwtAuthGuard, RolesGuard)
```

#### @User()
```typescript
// Извлекает request.user
export const User = createParamDecorator((data, ctx) => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
```

#### @CurrentUser()
```typescript
// Извлекает request.user или конкретное поле
export const CurrentUser = createParamDecorator((data, ctx) => {
  const req = ctx.switchToHttp().getRequest();
  const user = req.user;
  return data ? user?.[data] : user;
});
```

### 7.3 @GeographyColumn()

```typescript
// Создает PostGIS geometry column (Polygon, SRID 4326)
export function GeographyColumn(options?: ColumnOptions) {
  return Column({
    type: 'geometry',
    spatialFeatureType: 'Polygon',
    srid: 4326,
    ...options,
  });
}
```

### 7.4 AllExceptionsFilter (Global)

```typescript
@Catch()
class AllExceptionsFilter implements ExceptionFilter {
  catch(exception, host) {
    // HttpException -> return status + response + timestamp + path
    // Other exceptions -> 500 Internal Server Error
    // Logs all errors with Logger
  }
}
```

**Response format (error):**
```json
{
  "statusCode": 400,
  "message": "Bad request",
  "timestamp": "2026-11-22T11:00:00.000Z",
  "path": "/projects"
}
```

### 7.5 BodyValidationPipe (Global)

```typescript
// Валидирует ТОЛЬКО body DTO, пропускает query/params/user
// Config:
//   whitelist: true           — удаляет поля не из DTO
//   skipMissingProperties: true
//   disableErrorMessages: true
//   stopAtFirstError: false   — собирает все ошибки
```

---

## 8. Constants (src/common/constants/index.ts)

### 8.1 Pagination
```typescript
DEFAULT_PAGE = 1
DEFAULT_PAGE_SIZE = 10
MAX_PAGE_SIZE = 100
```

### 8.2 JWT Tokens
```typescript
ACCESS_TOKEN_EXPIRY = '1h'
REFRESH_TOKEN_EXPIRY_DAYS = 7
REFRESH_TOKEN_EXPIRY_MS = 604800000  // 7 days in ms
COOKIE_NAME = 'refreshtoken'
```

### 8.3 Cookie Settings
```typescript
COOKIE_CONFIG = {
  HTTP_ONLY: true,
  SECURE_PROD: true,
  SAMESITE_PROD: 'strict',
  SAMESITE_DEV: 'lax',
}
```

### 8.4 Security
```typescript
BCRYPT_SALT_ROUNDS = 10
```

### 8.5 Geo Search
```typescript
MAX_SEARCH_RADIUS_METERS = 100_000  // 100 km
POSTGIS_SRID = 4326
```

### 8.6 Project Roles
```typescript
PROJECT_ROLES = {
  VIEWER: 'viewer',
  EDITOR: 'editor',
  ADMIN: 'admin',
}

ROLE_READ = ['admin', 'editor', 'viewer']
ROLE_WRITE = ['admin', 'editor']
ROLE_ADMIN_ONLY = ['admin']
```

### 8.7 Project Status Workflow
```typescript
PROJECT_STATUS = {
  DRAFT: 'draft',
  IN_REVIEW: 'in_review',
  APPROVED: 'approved',
  RETURNED: 'returned',
}

STATUS_TRANSITIONS = {
  'draft': ['in_review', 'draft'],
  'in_review': ['approved', 'returned', 'in_review'],
  'approved': ['draft', 'in_review'],
  'returned': ['draft', 'in_review'],
}
```

### 8.8 DB Column Names (snake_case)
```typescript
DB = {
  PROJECT: { ID, OWNER_ID, NAME, DESCRIPTION, PICTURE, STATUS, CREATED_AT, UPDATED_AT, DELETED_AT },
  POLYGON: { ID, PROJECT_ID, NAME, COORDINATES, GEOMETRY, CREATED_BY, UPDATED_BY, CREATED_AT, UPDATED_AT, DELETED_AT },
  LAND_PLOT: { ID, CADASTRAL_NUMBER, AREA, LAND_CATEGORY, PERMITTED_USE, ADDRESS, STATUS, REGISTRATION_DATE, POLYGON_ID },
  MEMBERS: { PROJECT_ID, USER_ID, ROLE_IN_PROJECT, JOINED_AT },
  MAP_VIEW: { PROJECT_ID, USER_ID, LAT, LON, ZOOM },
  DOCUMENT: { ID, PROJECT_ID, LAND_PLOT_ID, UPLOADED_BY },
  USER: { ID, EMAIL, NAME, PASSWORD, IS_ACTIVE, CREATED_AT, UPDATED_AT },
}
```
---

## 9. Project Module — Overview

### 9.1 Структура

```
src/modules/project/
├── project.module.ts           # Импорты: 11 entities, 5 services
├── project.controller.ts       # 1158 строк — главный контроллер
├── project.service.ts          # 1439 строк — бизнес-логика
├── nspd.controller.ts          # 605 строк — НСПД контроллер
├── nspd.service.ts             # 817 строк — НСПД сервис
├── nspd/                       # НСПД подмодуль
│   ├── nspd.client.service.ts
│   ├── nspd.search.service.ts
│   ├── nspd.tab.service.ts
│   ├── nspd.types.ts           # ~1568 строк типов
│   └── nspd.errors.ts
├── services/                   # Дополнительные сервисы
└── dto/                        # DTOs
    ├── index.ts                # Exports all DTOs
    ├── project-response.dto.ts
    ├── polygon-response.dto.ts
    ├── land-plot-response.dto.ts
    ├── document-response.dto.ts
    ├── map-view-response.dto.ts
    ├── project-member-response.dto.ts
    ├── layer-folder.dto.ts
    ├── layer-object.dto.ts
    ├── comment.dto.ts
    ├── event.dto.ts
    └── update-land-plot.dto.ts
```

### 9.2 ProjectModule Imports

```typescript
TypeOrmModule.forFeature([
  Project, Polygon, ProjectMembers, MapView, LandPlot,
  User, Document, LayerFolder, LayerObject, Comment, Event,
])

Providers:
  - ProjectService
  - NSPDClientService
  - NSPDSearchService
  - NSPDTabService
  - NSPDService
```

### 9.3 Контроллеры

В ProjectModule два контроллера:
1. **ProjectController** — `/projects/*` — проекты, полигоны, участки, участники, карты, документы, слои, комментарии, события
2. **NSPDController** — `/projects/nspd/*` — интеграция с НСПД (nspd.gov.ru)

Все эндпоинты защищены `@UseGuards(JwtAuthGuard)` (кроме login/register в auth module).

---

## 10. Project Entity

```typescript
@Entity('projects')
class Project {
  id: number                    // PK
  name: string                  // NOT NULL
  description: string | null
  picture: string | null
  status: ProjectStatus         // ENUM: draft | in_review | approved | returned
  owner_id: number              // FK -> users.id
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null        // Soft delete

  // Relations
  owner: User                   // ManyToOne
  polygons: Polygon[]           // OneToMany
  mapViews: MapView[]           // OneToMany
  members: ProjectMembers[]     // OneToMany
  documents: Document[]         // OneToMany
  layerFolders: LayerFolder[]   // OneToMany
  layerObjects: LayerObject[]   // OneToMany
  comments: Comment[]           // OneToMany
  events: Event[]               // OneToMany
  landPlots: LandPlot[]         // OneToMany
}
```

### 10.1 ProjectStatus Enum

```typescript
enum ProjectStatus {
  DRAFT = 'draft',         // Черновик
  IN_REVIEW = 'in_review', // На проверке
  APPROVED = 'approved',   // Утверждён
  RETURNED = 'returned',   // Возвращён на доработку
}
```

### 10.2 Status Transitions

```
draft → in_review → approved → draft (loop back)
              ↓
            returned → draft (loop back)

Owner или Lead Engineer (roleInProject = ADMIN) могут менять статус.
```

---

## 11. Project Controller — API Endpoints

### 11.1 Projects CRUD

| Method | Path | Roles Guard | Description |
|--------|------|-------------|-------------|
| GET | `/projects/all` | admin, super_admin | Получить ВСЕ проекты в системе (paginated) |
| GET | `/projects` | — | Получить доступные проекты (owned + member) |
| GET | `/projects/my` | — | Получить проекты, где пользователь — владелец |
| GET | `/projects/member` | — | Получить проекты, где пользователь — участник |
| GET | `/projects/:id` | — | Получить проект по ID (с проверкой доступа) |
| POST | `/projects` | — | Создать проект (созватель = admin) |
| PUT | `/projects/:id` | — | Обновить проект (admin/editor) |
| DELETE | `/projects/:id` | — | Soft delete (только owner) |
| PUT | `/projects/:id/status` | — | Изменить статус проекта |
| POST | `/projects/:id/copy` | — | Создать копию проекта (новый ID, status = draft) |

**Query params:** `page`, `limit` (default: 1, 10)

### 11.2 Polygons

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/:id/polygons` | Получить полигоны проекта |
| POST | `/projects/:id/polygons` | Создать полигон (GeoJSON + PostGIS geometry) |
| GET | `/projects/polygons/:polygonId` | Получить полигон по ID |
| PUT | `/projects/polygons/:polygonId` | Обновить полигон |
| DELETE | `/projects/polygons/:polygonId` | Soft delete (admin only) |
| GET | `/projects/polygons/search/near` | Поиск в радиусе (PostGIS ST_DWithin) |
| GET | `/projects/polygons/search/intersects` | Поиск в bounding box (ST_Intersects) |
| GET | `/projects/polygons/search/nearest` | Ближайшие полигоны (все, даже без доступа) |
| POST | `/projects/polygons/search/intersections` | Проверка пересечений полигонов |

### 11.3 Land Plots

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/land-plots` | Получить участки (optional: `cadastral_number`) |
| POST | `/projects/land-plots` | Создать участок |
| GET | `/projects/land-plots/:id` | Получить участок по ID |
| PUT | `/projects/land-plots/:id` | Обновить участок |

### 11.4 Project Members

| Method | Path | Roles Guard | Description |
|--------|------|-------------|-------------|
| GET | `/projects/:id/members` | — | Получить участников |
| POST | `/projects/:id/members` | admin, super_admin | Добавить участника |
| DELETE | `/projects/:id/members/:userId` | admin, super_admin | Удалить участника |

### 11.5 Map Views

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/:id/map-views` | Получить сохранённые виды карты |
| POST | `/projects/:id/map-views` | Сохранить/обновить вид карты (lat, lon, zoom) |

### 11.6 Documents

| Method | Path | Description |
|--------|------|-------------|
| POST | `/projects/:id/documents` | Загрузить документ |
| GET | `/projects/:id/documents` | Получить документы проекта |
| GET | `/projects/documents/:documentId` | Получить документ по ID |
| DELETE | `/projects/documents/:documentId` | Удалить документ (admin) |

### 11.7 Layer Folders

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/:id/folders` | Получить иерархию папок/слоёв (дерево) |
| POST | `/projects/:id/folders` | Создать папку/слой |
| PUT | `/projects/folders/:folderId` | Обновить папку/слой |
| DELETE | `/projects/folders/:folderId` | Удалить папку и вложенные (admin) |

### 11.8 Layer Objects (Figma-style)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/layers/:layerFolderId/objects` | Получить объекты слоя |
| POST | `/projects/layers/:layerFolderId/objects` | Добавить объект на слой |
| PUT | `/projects/layer-objects/:layerObjectId` | Обновить свойства объекта |
| DELETE | `/projects/layer-objects/:layerObjectId` | Удалить объект со слоя |
| GET | `/projects/:id/layer-objects` | Все объекты слоёв проекта (группировка) |

### 11.9 Comments

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/:id/comments` | Получить комментарии (точки на карте) |
| POST | `/projects/:id/comments` | Создать комментарий |
| PUT | `/projects/comments/:commentId` | Обновить комментарий |
| DELETE | `/projects/comments/:commentId` | Удалить комментарий |

### 11.10 Events

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/:id/events` | Получить события проекта |
| POST | `/projects/:id/events` | Создать событие |
| PUT | `/projects/events/:eventId` | Обновить событие |
| DELETE | `/projects/events/:eventId` | Удалить событие |
---

## 12. Project Entities

### 12.1 Polygon Entity

```typescript
@Entity('polygons')
class Polygon {
  id: number
  project_id: number          // FK -> projects.id
  name: string
  coordinates: any            // JSONB — GeoJSON Polygon
  geometry: string            // PostGIS WKT POLYGON (auto-synced)
  created_by: number          // FK -> users.id
  updated_by: number          // FK -> users.id
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null      // Soft delete

  project: Project            // ManyToOne
  landPlots: LandPlot[]       // OneToMany
}
```

**Auto-sync hooks:**
- `@BeforeInsert() @BeforeUpdate() syncGeometry()` — конвертирует GeoJSON → WKT для PostGIS
- `@AfterLoad() loadGeometry()` — парсит JSON string → object при загрузке

**WKT format:** `POLYGON((lon1 lat1, lon2 lat2, ..., lon1 lat1))`

### 12.2 ProjectMembers Entity

```typescript
@Entity('project_members')
class ProjectMembers {
  projectId: number           // PK part 1
  userId: number              // PK part 2
  roleInProject: ProjectMemberRole  // ENUM: viewer | editor | admin
  joinedAt: Date              // Auto

  project: Project            // ManyToOne, CASCADE
  user: User                  // ManyToOne, CASCADE
}

enum ProjectMemberRole {
  VIEWER = 'viewer',
  EDITOR = 'editor',
  ADMIN = 'admin',
}
```

### 12.3 LandPlot Entity

```typescript
@Entity('land_plots')
class LandPlot {
  id: number
  project_id: number | null   // FK -> projects.id
  project: Project | null     // ManyToOne, CASCADE

  // Basic info
  cadastral_number: string | null   // UNIQUE
  area: number | null               // sq meters
  land_category: string | null
  permitted_use: string | null
  address: string | null
  status: string | null
  registration_date: Date | null

  // Geodetic data
  owner_name: string | null                    // Собственник/арендатор
  cadastral_cost: number | null                // Кадастровая стоимость
  coordinate_system: string | null             // Общеземная, Референцная, местная
  coordinates_data: Array<{                    // Поворотные точки
    point_number?: number
    x: number
    y: number
    h?: number
    method?: string
    accuracy_mt?: number
  }> | null
  measurement_method: string | null            // ГНСС, тахеометр, фотограмметрия
  accuracy_mt: number | null                   // Средняя квадратическая погрешность Mt
  boundary_marker_type: string | null          // Тип межевого знака
  adjacent_users: Array<{                      // Смежные землепользователи
    cadastral_number?: string
    name?: string
    fio?: string
    boundary_part?: string
  }> | null
  boundary_agreement_act: {                     // Акт согласования границ
    participants?: Array<{
      fio?: string
      address?: string
      signed?: boolean
    }>
    act_file?: string
    signed_at?: Date
  } | null
  boundary_description: string | null          // Описание прохождения границ

  polygon_id: number | null   // FK -> polygons.id
  polygon: Polygon | null     // ManyToOne, SET NULL
  documents: Document[]       // OneToMany
}
```

### 12.4 MapView Entity

```typescript
@Entity('map_views')
class MapView {
  id: number
  project_id: number          // FK -> projects.id
  user_id: number             // FK -> users.id
  lat: number                 // Широта центра
  lon: number                 // Долгота центра
  zoom: number                // 0-20
  createdAt: Date

  project: Project            // ManyToOne
  user: User                  // ManyToOne
}
```

### 12.5 Document Entity

```typescript
@Entity('project_documents')
class Document extends BaseEntity {
  id: number
  name: string
  type: DocumentType          // ENUM
  filePath: string            // S3 path / local path / URL
  fileSize: number | null     // bytes
  mimeType: string | null
  project_id: number | null   // FK -> projects.id
  land_plot_id: number | null // FK -> land_plots.id
  uploaded_by: number         // FK -> users.id
  uploadedAt: Date            // Auto
  description: string | null

  project: Project | null     // ManyToOne, CASCADE
  landPlot: LandPlot | null   // ManyToOne, SET NULL
  uploader: User | null       // ManyToOne, SET NULL
}

enum DocumentType {
  ASSIGNMENT = 'assignment',           // Задание на межевание
  RIGHT_DOCUMENT = 'right_document',   // Правоустанавливающие
  EXTRACT_EGRN = 'extract_egrp',       // Выписки ЕГРН
  BOUNDARY_AGREEMENT = 'boundary_agreement', // Акт согласования
  SURVEY_DATA = 'survey_data',         // Данные съемки
  PHOTO = 'photo',                     // Фотофиксация
  OTHER = 'other',
}
```

### 12.6 LayerFolder Entity

```typescript
@Entity('layer_folders')
class LayerFolder {
  id: number
  projectId: number           // FK -> projects.id
  type: LayerFolderType       // ENUM: folder | layer
  name: string                // Название папки/слоя
  parentId: number | null     // Self-reference for tree
  layerId: number | null
  orderIndex: number          // Порядок (z-index)
  isVisible: boolean          // DEFAULT true
  isCollapsed: boolean        // DEFAULT false
  description: string | null
  createdAt: Date
  updatedAt: Date

  project: Project            // ManyToOne
  parent: LayerFolder | null  // ManyToOne (self-ref)
  children: LayerFolder[]     // OneToMany (self-ref)
}

enum LayerFolderType {
  FOLDER = 'folder',
  LAYER = 'layer',
}
```

### 12.7 LayerObject Entity

```typescript
@Entity('layer_objects')
class LayerObject {
  id: number
  layerFolderId: number       // FK -> layer_folders.id
  polygonId: number           // FK -> polygons.id
  userId: number              // FK -> users.id
  objectName: string | null   // Имя объекта на слое (Figma-style)
  isVisible: boolean          // DEFAULT true
  isLocked: boolean           // DEFAULT false
  opacity: number             // 0-1, DEFAULT 1.0
  orderIndex: number          // DEFAULT 0
  createdAt: Date
  updatedAt: Date

  layerFolder: LayerFolder    // ManyToOne, CASCADE
  polygon: Polygon            // ManyToOne, CASCADE
  user: User | null           // ManyToOne, SET NULL
}
```

### 12.8 Comment Entity

```typescript
@Entity('comments')
class Comment {
  id: number
  project_id: number          // FK -> projects.id
  user_id: number             // FK -> users.id
  lat: number                 // Широта точки
  lng: number                 // Долгота точки
  text: string                // Текст замечания
  status: string | null       // 'open' | 'resolved' | 'dismissed'
  resolved_at: Date | null
  resolved_by: number | null  // FK -> users.id
  createdAt: Date
  updatedAt: Date

  project: Project            // ManyToOne
  user: User                  // ManyToOne
  resolvedBy: User | null     // ManyToOne
}
```

### 12.9 Event Entity

```typescript
@Entity('events')
class Event {
  id: number
  projectId: number           // FK -> projects.id
  userId: number              // FK -> users.id
  type: EventType             // ENUM: note | deadline | milestone | warning | meeting | field_work
  title: string               // Заголовок
  description: string | null
  goal: string | null         // Цель события

  // Date/time
  eventDate: Date | null      // Дата события
  eventTime: string | null    // Время события
  dueDate: Date | null        // Дедлайн
  isDone: boolean             // DEFAULT false
  doneAt: Date | null

  // Location
  locationName: string | null
  locationLat: number | null
  locationLng: number | null
  locationAddress: string | null
  locationCoordinates: { lat: number; lng: number } | null  // JSONB

  createdAt: Date
  updatedAt: Date

  project: Project            // ManyToOne, CASCADE
  user: User | null           // ManyToOne, SET NULL
}

enum EventType {
  NOTE = 'note',
  DEADLINE = 'deadline',
  MILESTONE = 'milestone',
  WARNING = 'warning',
  MEETING = 'meeting',
  FIELD_WORK = 'field_work',
}
```
---

## 13. Project Service — Бизнес-логика

### 13.1 Constructor Dependencies

```typescript
constructor(
  projectRepo: Repository<Project>,
  polygonRepo: Repository<Polygon>,
  landPlotRepo: Repository<LandPlot>,
  mapViewRepo: Repository<MapView>,
  membersRepo: Repository<ProjectMembers>,
  userRepo: Repository<User>,
  layerFolderRepo: Repository<LayerFolder>,
  layerObjectRepo: Repository<LayerObject>,
  commentRepo: Repository<Comment>,
  eventRepo: Repository<Event>,
  dataSource: DataSource,
) {}
```

---

### 13.2 Access Control

#### checkProjectAccess(projectId, userId, allowedRoles?)

```typescript
// Проверяет доступ пользователя к проекту
// allowedRoles по умолчанию: ['admin', 'editor', 'viewer']

// Логика:
// 1. Найти проект по ID
// 2. Если userId === owner_id → доступ разрешён
// 3. Проверить project_members на наличие записи с matching role
// 4. Если role не в allowedRoles → ForbiddenException

// Используется во всех методах сервиса для проверки доступа
```

#### checkSystemAdmin(userId)

```typescript
// Проверяет, что пользователь имеет роль 'admin' или 'super_admin'
// Используется для админских операций (добавление/удаление участников)
```

---

### 13.3 Projects CRUD

#### create(dto, ownerId)

```typescript
// 1. Создаёт проект через repo.create()
// 2. Сохраняет проект
// 3. Автоматически добавляет создателя как admin в project_members
// 4. Создаёт базовую структуру слоёв:
//    - Папка "Слои" (parentId: null)
//    - Слой "Полигоны" (parentId: folder.id)
// 5. Возвращает полный проект с sanitize
```

#### update(id, dto, userId)

```typescript
// 1. checkProjectAccess(id, userId, ['admin', 'editor'])
// 2. repo.update(id, { ...dto, updatedAt: new Date() })
// 3. Возвращает обновлённый проект
```

#### remove(id, userId)

```typescript
// 1. Найти проект
// 2. Проверить, что userId === owner_id
// 3. softDelete (set deleted_at = NOW())
// 4. Возвращает { message: 'Project deleted successfully' }
```

#### findOne(id, userId)

```typescript
// 1. QueryBuilder с relations: owner, polygons, members, members.user
// 2. WHERE id = :id AND deleted_at IS NULL
// 3. Если userId указан: AND (owner_id = :userId OR members.user_id = :userId)
// 4. Если не найден → NotFoundException
// 5. sanitizeProject() — убирает password из owner и members
```

#### findAllProjects(page, limit) — Admin only

```typescript
// findAndCount with:
// - where: deletedAt IS NULL
// - relations: owner, members, members.user
// - order: updatedAt DESC
// - paginate()
```

#### findAccessibleProjects(userId, page, limit)

```typescript
// where: owner_id = userId OR members.user_id = userId
// relations: owner, members, members.user
// sanitizeProjectWithMembers()
```

#### findOwnedProjects(userId, page, limit)

```typescript
// QueryBuilder:
// - LEFT JOIN owner, polygons
// - WHERE owner_id = userId AND deleted_at IS NULL
// - order: createdAt DESC
// - sanitizeOwner()
```

#### findMemberProjects(userId, page, limit)

```typescript
// QueryBuilder на membersRepo:
// - INNER JOIN project, LEFT JOIN owner, polygons
// - WHERE user_id = userId AND deleted_at IS NULL
// - order: joinedAt DESC
// - Возвращает project + memberRole + joinedAt
```

#### saveProjectCopy(projectId, userId)

```typescript
// 1. Найти оригинальный проект
// 2. Создать копию с name + " (копия)", status = draft, new owner_id
// 3. Добавить userId как admin в members
// 4. Возвращить новый проект
```

---

### 13.4 Polygons

#### createPolygon(projectId, dto, userId)

```typescript
// 1. checkProjectAccess(projectId, userId, ['admin', 'editor'])
// 2. serializeCoordinates(dto) → JSON string
// 3. generateWktFromGeoJSON(dto.coordinates) → WKT string
// 4. Raw INSERT INTO polygons (...) VALUES (...) RETURNING *
// 5. Если dto.layerFolderId указан:
//    - Найти layerFolder в проекте
//    - Добавить LayerObject (polygon на слой)
// 6. Возвращает созданный полигон
```

#### updatePolygon(id, dto, userId)

```typescript
// 1. Найти полигон
// 2. checkProjectAccess (admin only for delete, editor for update)
// 3. Динамический UPDATE с полями из DTO
// 4. Если coordinates обновлены → пересчитать geometry
// 5. RETURNING *
```

#### removePolygon(id, userId)

```typescript
// 1. Найти полигон
// 2. checkProjectAccess (admin only)
// 3. softDelete
```

#### findPolygons(projectId, userId)

```typescript
// 1. checkProjectAccess(projectId, userId)
// 2. repo.find({ where: { project_id: projectId }, relations: ['landPlots'] })
```

---

### 13.5 PostGIS Geo-queries

#### findPolygonsNearPoint(lat, lon, radius, userId?)

```typescript
// PostGIS ST_DWithin — поиск в радиусе (метры)
// SQL:
// SELECT * FROM polygons
// WHERE ST_DWithin(
//   polygon.geometry::geometry,
//   ST_SetSRID(ST_MakePoint(:lon, :lat), 4326),
//   :radius
// )
// Если userId: AND (project_id IN (owned OR member projects))
// Max radius: 100,000 meters (100 km)
```

#### findPolygonsInArea(dto, userId)

```typescript
// PostGIS ST_Intersects — поиск в bounding box
// SQL:
// SELECT * FROM polygons
// WHERE ST_Intersects(
//   polygon.geometry::geometry,
//   ST_MakeEnvelope(:minLon, :minLat, :maxLon, :maxLat, 4326)
// )
// Если userId: filter by project access
```

#### findNearestPolygons(lat, lon, limit)

```typescript
// ST_Distance ordering — ближайшие к точке
// ВКЛЮЧАЕТ все полигоны, даже из проектов без доступа
// ORDER BY ST_Distance(...) ASC
// LIMIT :limit
```

#### checkPolygonIntersections(coordinates, excludePolygonId?)

```typescript
// Конвертирует GeoJSON → WKT
// ST_Intersects проверка с существующими полигонами
// Возвращает:
// {
//   intersects: boolean,
//   count: number,
//   polygons: [{ id, name, project_id }]
// }
```

---

### 13.6 Land Plots

#### createLandPlot(dto, userId)

```typescript
// 1. Проверить уникальность cadastral_number
// 2. Если polygon_id указан:
//    - Найти polygon
//    - checkProjectAccess (admin/editor)
// 3. repo.create({ ...dto, polygon_id })
// 4. repo.save()
```

#### updateLandPlot(id, dto, userId)

```typescript
// 1. Найти plot с polygon и project
// 2. Определить projectId через polygon или direct project_id
// 3. checkProjectAccess (admin/editor)
// 4. Проверить уникальность cadastral_number при обновлении
// 5. Object.assign(plot, dto)
// 6. repo.save()
```

#### findLandPlots(cadastral?, userId)

```typescript
// QueryBuilder:
// LEFT JOIN polygon
// Если cadastral: WHERE cadastral_number = :cadastral
// Если userId: filter by project access
```

---

### 13.7 Members

#### addMember(projectId, dto, currentUserId)

```typescript
// 1. checkSystemAdmin(currentUserId) — только системные админы
// 2. Проверить, что пользователь уже не в проекте
// 3. repo.save({ projectId, userId: dto.userId, roleInProject: dto.role })
```

#### removeMember(projectId, userId, currentUserId)

```typescript
// 1. checkSystemAdmin(currentUserId)
// 2. membersRepo.delete({ projectId, userId })
```

---

### 13.8 Map Views

#### saveMapView(projectId, dto, userId)

```typescript
// 1. checkProjectAccess(projectId, userId)
// 2. Найти существующий view (project_id + user_id)
// 3. Если есть → update, иначе → create
```

---

### 13.9 Documents

#### uploadDocument(projectId, dto, userId)

```typescript
// 1. checkProjectAccess(projectId, userId)
// 2. Document.create({ ...dto, project_id, uploaded_by })
// 3. Document.save()
```

#### getProjectDocuments(projectId, userId)

```typescript
// 1. checkProjectAccess(projectId, userId)
// 2. Document.find({ where: { project_id }, relations: ['uploader'] })
// 3. sanitizeOwner(uploader)
```

#### deleteDocument(documentId, userId)

```typescript
// 1. Найти документ
// 2. checkProjectAccess (admin only)
// 3. Document.delete(documentId)
```

---

### 13.10 Layer Folders (Tree)

#### getLayerFolders(projectId, userId)

```typescript
// 1. checkProjectAccess(projectId, userId)
// 2. repo.find({ where: { projectId }, order: { orderIndex: 'ASC' } })
// 3. buildFolderTree(folders) — flat → hierarchical tree
```

#### buildFolderTree(folders)

```typescript
// Build hierarchical tree from flat list:
// 1. Создать Map<id, { ...folder, children: [] }>
// 2. Для каждой папки:
//    - Если parentId есть → добавить в children родителя
//    - Иначе → добавить в roots
// 3. Return roots
```

#### createLayerFolder(projectId, dto, userId)

```typescript
// 1. checkProjectAccess(projectId, userId, ['admin', 'editor'])
// 2. Если parentId указан → проверить, что принадлежит тому же проекту
// 3. repo.create({ ...dto, projectId })
// 4. repo.save()
```

#### removeLayerFolder(folderId, userId)

```typescript
// 1. checkProjectAccess (admin only)
// 2. repo.delete({ parentId: folderId }) — children first
// 3. repo.delete(folderId)
```

---

### 13.11 Layer Objects

#### getLayerObjects(layerFolderId, userId)

```typescript
// 1. Найти folder, проверить access
// 2. repo.find({ where: { layerFolderId }, relations: ['polygon', 'user'] })
// 3. order: orderIndex ASC
```

#### createLayerObject(projectId, dto, userId)

```typescript
// 1. checkProjectAccess (admin/editor)
// 2. Проверить folder в проекте
// 3. Проверить polygon существует
// 4. Проверить, что polygon уже не на этом слое
// 5. repo.create({ ...dto, isVisible: true, isLocked: false, opacity: 1.0 })
// 6. repo.save()
```

#### updateLayerObject(layerObjectId, dto, userId)

```typescript
// 1. Найти с layerFolder.project
// 2. checkProjectAccess (admin/editor)
// 3. Object.assign + save
```

#### removeLayerObject(layerObjectId, userId)

```typescript
// 1. Найти с layerFolder.project
// 2. checkProjectAccess (admin only)
// 3. repo.delete()
```

#### getProjectLayerObjects(projectId, userId)

```typescript
// 1. checkProjectAccess
// 2. repo.find({ where: { layerFolder: { projectId } }, relations: ['layerFolder', 'polygon', 'user'] })
// 3. Group by layerFolderId → Map<number, any[]>
// 4. Return Object.fromEntries(grouped)
```

---

### 13.12 Comments

#### createComment(projectId, dto, userId)

```typescript
// 1. checkProjectAccess
// 2. repo.create({ ...dto, project_id, user_id, status: 'open' })
// 3. repo.save()
```

#### updateComment(commentId, dto, userId)

```typescript
// 1. Найти comment
// 2. checkProjectAccess (admin/editor)
// 3. Если status === 'resolved' → set resolved_at, resolved_by
// 4. Object.assign + save
```

#### removeComment(commentId, userId)

```typescript
// 1. Найти comment
// 2. checkProjectAccess (admin/editor)
// 3. repo.delete()
```

---

### 13.13 Events

#### createEvent(projectId, dto, userId)

```typescript
// 1. checkProjectAccess
// 2. repo.create({ ...dto, projectId, userId })
// 3. Auto-populate locationCoordinates из locationLat/locationLng
// 4. repo.save()
```

#### updateEvent(eventId, dto, userId)

```typescript
// 1. Найти event
// 2. checkProjectAccess (admin/editor)
// 3. Если isDone === true → set doneAt = NOW()
// 4. Auto-populate locationCoordinates
// 5. Object.assign + save
```

#### removeEvent(eventId, userId)

```typescript
// 1. Найти event
// 2. checkProjectAccess (admin only)
// 3. repo.delete()
```
---

## 14. DTOs (Data Transfer Objects)

### 14.1 Project DTOs

#### CreateProjectDto
| Field | Type | Validators |
|-------|------|------------|
| name | string | `@IsString()`, `@MinLength(3)`, `@MaxLength(100)` |
| description | string \| undefined | `@IsString()`, `@IsOptional()` |
| picture | string \| undefined | `@IsUrl()`, `@IsOptional()` |

#### UpdateProjectDto
```typescript
// PartialType(CreateProjectDto) — все поля optional
```

### 14.2 Polygon DTOs

#### CreatePolygonDto
| Field | Type | Validators |
|-------|------|------------|
| name | string | `@IsString()`, `@MinLength(1)` |
| coordinates | GeoJSON | `@IsObject()` |
| landPlotId | number \| undefined | `@IsOptional()` |
| layerFolderId | number \| undefined | `@IsOptional()`, `@IsInt()`, `@Min(1)` |

**Coordinates format:**
```json
{
  "type": "Polygon",
  "coordinates": [
    [
      [37.6173, 55.7558],
      [37.62, 55.7558],
      [37.62, 55.76],
      [37.6173, 55.76],
      [37.6173, 55.7558]
    ]
  ]
}
```

#### UpdatePolygonDto
| Field | Type |
|-------|------|
| name | string \| undefined |
| coordinates | GeoJSON \| undefined |

### 14.3 Geo Search DTOs

#### GeoSearchDto (Bounding Box)
| Field | Type | Validators |
|-------|------|------------|
| minLat | number | `@IsNumber()`, `@Min(-90)`, `@Max(90)` |
| maxLat | number | `@IsNumber()`, `@Min(-90)`, `@Max(90)` |
| minLon | number | `@IsNumber()`, `@Min(-180)`, `@Max(180)` |
| maxLon | number | `@IsNumber()`, `@Min(-180)`, `@Max(180)` |
| bounds | object \| undefined | `{ minLat, maxLat, minLon, maxLon }` |

#### GeoNearSearchDto (Point + Radius)
| Field | Type | Validators |
|-------|------|------------|
| lat | number | `@IsNumber()`, `@Min(-90)`, `@Max(90)` |
| lon | number | `@IsNumber()`, `@Min(-180)`, `@Max(180)` |
| radius | number | `@IsNumber()`, `@Min(1)` |

### 14.4 Land Plot DTOs

#### CreateLandPlotDto
| Field | Type | Validators |
|-------|------|------------|
| cadastral_number | string | `@IsString()` |
| area | number | `@IsNumber()`, `@Min(0)` |
| land_category | string | `@IsString()` |
| permitted_use | string | `@IsString()` |
| address | string | `@IsString()` |
| status | string | `@IsString()`, enum: active/archived/pending |
| registration_date | Date | `@IsDate()`, `@Type(() => Date)` |
| polygon_id | number \| undefined | `@IsOptional()`, `@IsNumber()` |

#### UpdateLandPlotDto
```typescript
// Все поля CreateLandPlotDto optional (PartialType)
```

### 14.5 Member DTOs

#### AddMemberDto
| Field | Type | Validators |
|-------|------|------------|
| userId | number | `@IsInt()`, `@Min(1)` |
| role | ProjectRole | `@IsEnum(ProjectRole)` |

```typescript
enum ProjectRole {
  VIEWER = 'viewer',
  EDITOR = 'editor',
  ADMIN = 'admin',
}
```

### 14.6 Map View DTO

#### CreateMapViewDto
| Field | Type | Validators |
|-------|------|------------|
| lat | number | `@IsNumber()`, `@Min(-90)`, `@Max(90)` |
| lon | number | `@IsNumber()`, `@Min(-180)`, `@Max(180)` |
| zoom | number | `@IsInt()`, `@Min(0)`, `@Max(20)` |

### 14.7 Layer Folder DTOs

#### CreateLayerFolderDto
| Field | Type | Description |
|-------|------|-------------|
| projectId | number | ID проекта |
| type | LayerFolderType | folder или layer |
| name | string | Название |
| parentId | number \| undefined | Родительская папка |
| orderIndex | number | Порядок |
| isVisible | boolean | DEFAULT true |
| isCollapsed | boolean | DEFAULT false |
| description | string \| undefined | Описание |

#### UpdateLayerFolderDto
```typescript
// Все поля optional (PartialType)
```

### 14.8 Layer Object DTOs

#### CreateLayerObjectDto
| Field | Type | Description |
|-------|------|-------------|
| layerFolderId | number | ID слоя/папки |
| polygonId | number | ID полигона |
| objectName | string \| undefined | Имя объекта |
| isVisible | boolean | DEFAULT true |
| isLocked | boolean | DEFAULT false |
| opacity | number | 0-1, DEFAULT 1.0 |
| orderIndex | number | DEFAULT 0 |

#### UpdateLayerObjectDto
```typescript
// Все поля optional (PartialType)
```

### 14.9 Comment DTOs

#### CreateCommentDto
| Field | Type | Validators |
|-------|------|------------|
| projectId | number | `@IsInt()`, `@Min(1)` |
| lat | number | `@IsNumber()`, `@Min(-90)`, `@Max(90)` |
| lng | number | `@IsNumber()`, `@Min(-180)`, `@Max(180)` |
| text | string | `@IsString()` |
| status | string \| undefined | DEFAULT 'open' |

#### UpdateCommentDto
| Field | Type |
|-------|------|
| text | string \| undefined |
| lat | number \| undefined |
| lng | number \| undefined |
| status | string \| undefined ('open', 'resolved', 'dismissed') |

### 14.10 Event DTOs

#### CreateEventDto
| Field | Type | Validators |
|-------|------|------------|
| projectId | number | `@IsInt()`, `@Min(1)` |
| type | EventType | `@IsEnum(EventType)` |
| title | string | `@IsString()` |
| description | string \| undefined | `@IsOptional()` |
| goal | string \| undefined | `@IsOptional()` |
| eventDate | Date \| undefined | `@IsOptional()`, `@IsDate()` |
| eventTime | string \| undefined | `@IsOptional()` |
| locationName | string \| undefined | `@IsOptional()` |
| locationLat | number \| undefined | `@IsOptional()`, `@IsNumber()` |
| locationLng | number \| undefined | `@IsOptional()`, `@IsNumber()` |
| locationAddress | string \| undefined | `@IsOptional()` |
| locationCoordinates | object \| undefined | `{ lat, lng }` |
| dueDate | Date \| undefined | `@IsOptional()`, `@IsDate()` |
| isDone | boolean \| undefined | `@IsOptional()` |

#### UpdateEventDto
```typescript
// Все поля optional (PartialType)
```

---

## 15. Reference Data Module

### 15.1 Структура

```
src/modules/reference-data/
├── reference-data.module.ts    # Импорты: 4 entities
├── reference-data.controller.ts
├── reference-data.service.ts
└── entities/
    ├── land-category.entity.ts
    ├── permitted-use.entity.ts
    ├── boundary-marker-type.entity.ts
    └── precision-standard.entity.ts
```

### 15.2 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/reference/land-categories` | Получить все категории земель |
| POST | `/reference/land-categories` | Создать категорию земель |
| GET | `/reference/permitted-uses` | Получить ВРИ (optional: `landCategoryId`) |
| POST | `/reference/permitted-uses` | Создать ВРИ |
| GET | `/reference/marker-types` | Получить типы межевых знаков |
| POST | `/reference/marker-types` | Создать тип межевого знака |
| GET | `/reference/precision-standards` | Получить нормативы точности |
| GET | `/reference/precision-standards/:category` | Получить норматив по категории |
| POST | `/reference/precision-standards` | Создать норматив точности |

### 15.3 Entities

#### LandCategory
```typescript
@Entity('reference_land_categories')
class LandCategory {
  id: number
  name: string              // UNIQUE
  description: string | null
  code: string | null       // ОКВТ код
  isActive: boolean         // DEFAULT true
  createdAt: Date
  updatedAt: Date
}
```

#### PermittedUse
```typescript
@Entity('reference_permitted_uses')
class PermittedUse {
  id: number
  name: string              // UNIQUE
  landCategoryId: number | null
  description: string | null
  isActive: boolean         // DEFAULT true
  createdAt: Date
  updatedAt: Date
}
```

#### BoundaryMarkerType
```typescript
@Entity('reference_boundary_marker_types')
class BoundaryMarkerType {
  id: number
  name: string              // UNIQUE
  description: string | null
  materialRequirements: string | null
  isActive: boolean         // DEFAULT true
  createdAt: Date
  updatedAt: Date
}
```

#### PrecisionStandard
```typescript
@Entity('reference_precision_standards')
class PrecisionStandard {
  id: number
  landCategory: string      // Категория земель
  maxAccuracyMt: number     // Максимальная точность Mt (м)
  allowedAreaDeviation: number     // Допустимое расхождение площади ΔS
  allowedPerimeterDeviation: number // Допустимое расхождение периметра ΔР
  allowedPointDeviation: number    // Допустимое отклонение точки (м)
  note: string | null       // Ссылка на норматив
  isActive: boolean         // DEFAULT true
  createdAt: Date
  updatedAt: Date
}
```

### 15.4 ReferenceDataService

#### initializeDefaults()

```typescript
// Seeds default land categories:
// - Земли сельскохозяйственного назначения (05000000000)
// - Земли населённых пунктов (02000000000)
// - Земли промышленного назначения (09000000000)
// - Земли особо охраняемых территорий (15000000000)

// Seeds default precision standards:
// - Сельхоз: Mt=2.5, area=0.05, perimeter=0.1, point=0.25
// - Населённые: Mt=1.0, area=0.02, perimeter=0.05, point=0.1
// - Промышленные: Mt=1.0, area=0.02, perimeter=0.05, point=0.1
```
---

## 16. AI Module

### 16.1 Структура

```
src/modules/ai/
├── ai.module.ts           # Импорты: Project, Polygon, LandPlot
├── ai.controller.ts       # 6 эндпоинтов
└── ai.service.ts          # Заглушки/TBD
```

### 16.2 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/ai/overlap-analysis/:projectId` | Анализ пересечений полигонов |
| GET | `/ai/norm-check/:projectId` | Проверка соответствия нормам |
| POST | `/ai/generate-division` | Генерация вариантов раздела участков |
| POST | `/ai/nlp-command` | Обработка текстовой команды (NLP) |
| GET | `/ai/cadastre-question?q=...` | Ответ на вопрос по кадастру |
| GET | `/ai/context-analysis/:projectId` | Анализ контекста местности |

### 16.3 AiService — Текущее состояние

**Все методы — заглушки (TODO), кроме answerCadastreQuestion:**

```typescript
// analyzeOverlaps(projectId) — TODO: PostGIS ST_Intersection
// checkNormCompliance(projectId) — TODO: мин/макс площадь, размеры
// generateDivisionOptions(projectId, targetCount, requirements) — TODO: AI алгоритм
// processNaturalLanguageCommand(userId, command) — TODO: NLP
// answerCadastreQuestion(question) — Частично реализован (keyword matching)
// analyzeContext(projectId) — TODO: анализ спутниковых снимков
```

**answerCadastreQuestion — partial implementation:**

```typescript
// Keyword matching:
// "точность" / "погрешность" → Mt=2.5м (сельхоз) или Mt=1.0м (населённые)
// "акт" / "согласование" → требования к акту согласования границ
// Остальное → "база знаний в процессе наполнения"
```

### 16.4 Interfaces

```typescript
interface OverlapConflict {
  type: 'overlap' | 'encroachment' | 'gap';
  severity: 'critical' | 'warning' | 'info';
  polygonId: number;
  description: string;
  area: number;
}

interface DivisionOption {
  id: number;
  polygons: Array<{ type: string; coordinates: number[][][] }>;
  areas: number[];
  meetsRequirements: boolean;
  notes: string;
}

interface NormCheckResult {
  passed: boolean;
  field: string;
  actual: number;
  threshold: number;
  message: string;
}
```

---

## 17. NSPD Module (НСПД — National Spatial Data System)

### 17.1 Overview

Интеграция с `nspd.gov.ru` — Национальная Система Пространственных Данных.

**Компоненты:**
- `NSPDService` — WMS карты, слои, кэш, конвертация координат
- `NSPDClientService` — HTTP клиент для НСПД
- `NSPDSearchService` — Поиск объектов (text, point, contour)
- `NSPDTabService` — Вкладки данных (части ЗУ, связанные ЗУ, ВРИ и т.д.)
- `nspd.types.ts` — ~1568 строк TypeScript типов для НСПД
- `nspd.errors.ts` — Кастомная иерархия ошибок

### 17.2 NSPDController Endpoints

#### Layers
| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/nspd/layers` | Получить список слоёв НСПД |
| GET | `/projects/nspd/layers/:layerId` | Информация о слое |
| GET | `/projects/nspd/layers/:layerId/legend` | Легенда/метаданные слоя |

#### Map
| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/nspd/map/url` | Получить URL WMS-карты |
| GET | `/projects/nspd/map` | Получить WMS-карту как PNG |

#### Search
| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/nspd/search?query=...` | Поиск объектов по query |
| GET | `/projects/nspd/search/layer?query=&layerId=` | Поиск в конкретном слое |
| GET | `/projects/nspd/search/at-point?lat=&lng=&layerId=` | Поиск по координатам (WMS GetFeatureInfo) |
| POST | `/projects/nspd/search/contour` | Поиск в контуре (полигоне) |

#### Tab Data
| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/nspd/tab/land-parts/:geomId?categoryId=` | Части ЗУ |
| GET | `/projects/nspd/tab/land-links/:geomId?categoryId=` | Связанные ЗУ |
| GET | `/projects/nspd/tab/permission-type/:geomId?categoryId=` | Виды разрешенного использования |
| GET | `/projects/nspd/tab/composition-land/:geomId?categoryId=` | Состав ЕЗП |
| GET | `/projects/nspd/tab/build-parts/:geomId?categoryId=` | Части ОКС |
| GET | `/projects/nspd/tab/objects?objdocId=&registersId=` | Объекты (без координат) |

#### Utilities
| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/nspd/coords/convert?lat=&lon=` | Конвертация EPSG:4326 ↔ EPSG:3857 |
| GET | `/projects/nspd/cache/stats` | Статистика кэша |
| POST | `/projects/nspd/cache/clear` | Очистить кэш |

### 17.3 NSPDService — Ключевые методы

```typescript
// getLayers() => NSPDLayerConfig[]
//   - Возвращает ~60+ слоёв (NSPD_DEFAULT_LAYERS)
//   - Кэшируется (TTL: 1 hour)

// getLayerInfo(layerId) => NSPDLayerConfig | null

// getLayerLegend(layerId) => NSPDLegend | null
//   - WMS GetLegendGraphic request

// getMapImageUrl(layerId, bbox, width, height) => string
//   - WMS GetMap URL builder

// getMapImage(layerId, bbox, width, height) => Buffer
//   - Fetch WMS GetMap as PNG image
//   - Кэшируется

// latLonToWebMercator(lat, lon) => [x, y]
//   - EPSG:4326 → EPSG:3857

// webMercatorToLatLon(x, y) => [lat, lon]
//   - EPSG:3857 → EPSG:4326

// createMercatorBbox(minLat, minLon, maxLat, maxLon) => [minX, minY, maxX, maxY]
//   - Создать bbox в Web Mercator
```

### 17.4 NSPD Default Layers (выборка)

```typescript
[
  { id: 36048, name: 'Земельные участки из ЕГРН' },
  { id: 36049, name: 'Здания' },
  { id: 36328, name: 'Сооружения' },
  { id: 36329, name: 'Объекты незавершенного строительства' },
  { id: 36070, name: 'Кадастровые районы' },
  { id: 36071, name: 'Кадастровые округа' },
  { id: 855413, name: 'Кадастровые кварталы' },
  { id: 875845, name: 'Зоны с особыми условиями' },
  { id: 879243, name: 'Красные линии' },
  { id: 37236, name: 'Кадастровая стоимость объекта' },
  // ... ещё ~50 слоёв
]
```

### 17.5 NSPD HTTP Client

```typescript
// Создает https.Agent с rejectUnauthorized: false
// (для self-signed SSL сертификатов nspd.gov.ru)
// User-Agent rotation (3 browser strings)
// Referer: https://nspd.gov.ru/map?thematic=PKK
// Timeout: 10s (legend), 15s (map image)
```

---

## 18. Docker Compose

### 18.1 Services

```yaml
services:
  db:              # PostGIS 16-3.4
    image: postgis/postgis:16-3.4
    ports: ${POSTGRES_PORT}:5432
    volumes: pgdata

  redis:           # Redis 7 Alpine
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes: redisdata

  pgadmin:         # PGAdmin 8
    image: dpage/pgadmin4:8
    ports: ${PGADMIN_PORT}:80

  backend:         # NestJS
    build: .
    ports: ${BACKEND_PORT}:4000
    depends_on: [db, redis]
```

### 18.2 Build & Run

```bash
# Generate migration
yarn migration:generate -n NameOfMigration

# Run migration
yarn migration:run

# Revert last migration
yarn migration:revert

# Seed database
yarn seed

# Build
yarn build

# Start dev
yarn start:dev

# Start prod
yarn start:prod
```

### 18.3 Test Scripts

```bash
# test-api.sh — базовые тесты API
# test-api-full.sh — полные тесты API
```

---

## 19. Security & Patterns

### 19.1 Authentication Flow

```
1. POST /auth/register → { access_token, user, refresh_cookie }
2. POST /auth/login → { access_token, user, refresh_cookie }
3. GET /auth/profile (Bearer token) → user
4. POST /auth/refresh (refresh_cookie) → { access_token } (new cookie)
```

### 19.2 Authorization Matrix

| Role | System | Project Owner | Project Admin | Project Editor | Project Viewer |
|------|--------|---------------|---------------|----------------|----------------|
| Read own profile | ✅ | ✅ | ✅ | ✅ | ✅ |
| List all users | ✅ (admin) | — | — | — | — |
| Create project | ✅ | ✅ | ✅ | ✅ | ✅ |
| Update own project | ✅ | ✅ | ✅ | ✅ | ✅ |
| Delete own project | ✅ | ✅ | — | — | — |
| Add members | ✅ (admin) | — | ✅ | — | — |
| Create polygon | ✅ | ✅ | ✅ | ✅ | — |
| Delete polygon | ✅ | ✅ | ✅ | — | — |
| Upload document | ✅ | ✅ | ✅ | ✅ | — |
| Delete document | ✅ | ✅ | ✅ | — | — |
| Change status | ✅ | ✅ | ✅ | — | — |

### 19.3 Soft Deletes

Модели с soft delete (deletedAt column):
- `users` — deletedAt
- `projects` — deletedAt
- `polygons` — deletedAt
- Все остальные — hard delete (CASCADE)

### 19.4 Pagination Pattern

```typescript
// Response format:
{
  data: T[],
  total: number,
  page: number,
  limit: number,
  totalPages: number
}

// Default: page=1, limit=10, max=100
```

### 19.5 Error Handling

```typescript
// HttpException → { statusCode, message, timestamp, path }
// 400 Bad Request — validation error, invalid params
// 401 Unauthorized — missing/invalid token
// 403 Forbidden — insufficient permissions
// 404 Not Found — resource not found
// 500 Internal Server Error — unexpected error
```

---

## 20. Quick Reference

### 20.1 Base URLs

| Environment | URL |
|-------------|-----|
| Local Dev | `http://localhost:4000` |
| Swagger | `http://localhost:4000/api` |
| Auth (public) | `/auth/login`, `/auth/register`, `/auth/refresh` |
| Protected | Все `/projects/*`, `/users/*`, `/reference/*`, `/ai/*`, `/projects/nspd/*` |

### 20.2 Auth Header

```
Authorization: Bearer <access_token>
```

### 20.3 Key Files Summary

| File | Purpose | Lines |
|------|---------|-------|
| `src/main.ts` | Entry point, global setup | 52 |
| `src/app.module.ts` | Root module | 83 |
| `src/modules/auth/auth.service.ts` | JWT auth logic | 258 |
| `src/modules/auth/auth.controller.ts` | Auth endpoints | 82 |
| `src/modules/users/users.service.ts` | User CRUD | 107 |
| `src/modules/project/project.controller.ts` | Main controller | 1158 |
| `src/modules/project/project.service.ts` | Business logic | 1439 |
| `src/modules/project/nspd.controller.ts` | NSPD controller | 605 |
| `src/modules/project/nspd.service.ts` | NSPD service | 817 |
| `src/common/constants/index.ts` | All constants | 134 |
| `src/modules/ai/ai.service.ts` | AI stubs | 235 |

### 20.4 Database Tables

```
users
refresh_tokens
roles
permissions
user_roles
role_permissions
projects
polygons
project_members
land_plots
map_views
project_documents
layer_folders
layer_objects
comments
events
reference_land_categories
reference_permitted_uses
reference_boundary_marker_types
reference_precision_standards
```

---

## 21. TODO / Future Work

### 21.1 AI Module
- [ ] Реализовать overlap analysis через PostGIS ST_Intersection
- [ ] Реализовать norm compliance checks
- [ ] Реализовать AI division algorithm
- [ ] Подключить NLP (LLM API)
- [ ] Реализовать RAG для cadastre questions
- [ ] Реализовать context analysis (satellite imagery)

### 21.2 General
- [ ] Подключить Redis для кэширования
- [ ] Добавить rate limiting
- [ ] Добавить logging (Winston/Pino)
- [ ] Добавить file upload (S3/Multer)
- [ ] Добавить email verification
- [ ] Добавить 2FA
- [ ] Добавить audit logs
- [ ] Добавить WebSocket для real-time updates

### 21.3 NSPD
- [ ] Улучшить обработку ошибок
- [ ] Добавить retry logic
- [ ] Добавить более агрессивное кэширование
- [ ] Поддержать больше типов слоев
