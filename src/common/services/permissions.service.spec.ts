import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PermissionsService } from './permissions.service';
import { Permission } from 'src/modules/users/entities/permission.entity';
import { RolePermissions } from 'src/modules/users/entities/role-permissions.entity';
import { UserRoles } from 'src/modules/users/entities/user-roles.entity';
import { Role } from 'src/modules/users/entities/role.entity';

describe('PermissionsService', () => {
  let service: PermissionsService;

  const mockRole: Role = { id: 1, name: 'admin' } as Role;
  const mockPermission = { id: 1, name: 'projects:create' };
  const mockUserRolesRepo = {
    find: jest.fn(),
  };
  const mockRolePermissionsRepo = {
    find: jest.fn(),
  };
  const mockPermissionRepo = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsService,
        {
          provide: getRepositoryToken(UserRoles),
          useValue: mockUserRolesRepo,
        },
        {
          provide: getRepositoryToken(RolePermissions),
          useValue: mockRolePermissionsRepo,
        },
        {
          provide: getRepositoryToken(Permission),
          useValue: mockPermissionRepo,
        },
      ],
    }).compile();

    service = module.get<PermissionsService>(PermissionsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('hasPermission', () => {
    it('should return false when user has no roles', async () => {
      mockUserRolesRepo.find.mockResolvedValue([]);

      const result = await service.hasPermission(1, 'projects:create');
      expect(result).toBe(false);
    });

    it('should return true when user role has the permission', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: mockRole },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: mockPermission,
        },
      ]);

      const result = await service.hasPermission(1, 'projects:create');
      expect(result).toBe(true);
    });

    it('should return false when user role does not have the permission', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: mockRole },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: { id: 1, name: 'projects:read' },
        },
      ]);

      const result = await service.hasPermission(1, 'projects:create');
      expect(result).toBe(false);
    });

    it('should check across multiple roles', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'admin' } },
        { user_id: 1, role_id: 2, role: { id: 2, name: 'editor' } },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: { id: 1, name: 'projects:create' },
        },
      ]);

      const result = await service.hasPermission(1, 'projects:create');
      expect(result).toBe(true);
    });
  });

  describe('hasAnyPermission', () => {
    it('should return true for super_admin regardless of permissions', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'super_admin' } },
      ]);

      const result = await service.hasAnyPermission(1, [
        'projects:create',
        'users:manage',
      ]);
      expect(result).toBe(true);
    });

    it('should return true when user has at least one of the permissions', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'admin' } },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: { id: 1, name: 'projects:read' },
        },
        {
          role_id: 1,
          permission_id: 2,
          permission: { id: 2, name: 'projects:update' },
        },
      ]);

      const result = await service.hasAnyPermission(1, [
        'projects:read',
        'projects:delete',
      ]);
      expect(result).toBe(true);
    });

    it('should return false when user has none of the permissions', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'viewer' } },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: { id: 1, name: 'projects:read' },
        },
      ]);

      const result = await service.hasAnyPermission(1, [
        'projects:create',
        'projects:delete',
      ]);
      expect(result).toBe(false);
    });

    it('should return false when user has no roles', async () => {
      mockUserRolesRepo.find.mockResolvedValue([]);

      const result = await service.hasAnyPermission(1, ['projects:create']);
      expect(result).toBe(false);
    });
  });

  describe('hasAllPermissions', () => {
    it('should return true for super_admin regardless of permissions', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'super_admin' } },
      ]);

      const result = await service.hasAllPermissions(1, [
        'projects:create',
        'projects:delete',
      ]);
      expect(result).toBe(true);
    });

    it('should return true when user has all required permissions', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'admin' } },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: { id: 1, name: 'projects:read' },
        },
        {
          role_id: 1,
          permission_id: 2,
          permission: { id: 2, name: 'projects:update' },
        },
      ]);

      const result = await service.hasAllPermissions(1, [
        'projects:read',
        'projects:update',
      ]);
      expect(result).toBe(true);
    });

    it('should return false when user is missing at least one permission', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'admin' } },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: { id: 1, name: 'projects:read' },
        },
      ]);

      const result = await service.hasAllPermissions(1, [
        'projects:read',
        'projects:update',
      ]);
      expect(result).toBe(false);
    });
  });

  describe('getUserPermissions', () => {
    it('should return empty array when user has no roles', async () => {
      mockUserRolesRepo.find.mockResolvedValue([]);

      const result = await service.getUserPermissions(1);
      expect(result).toEqual([]);
    });

    it('should return all permissions for the user roles', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'admin' } },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: { id: 1, name: 'projects:read' },
        },
        {
          role_id: 1,
          permission_id: 2,
          permission: { id: 2, name: 'projects:create' },
        },
      ]);

      const result = await service.getUserPermissions(1);
      expect(result).toContain('projects:read');
      expect(result).toContain('projects:create');
      expect(result).toHaveLength(2);
    });

    it('should deduplicate permissions across multiple roles', async () => {
      mockUserRolesRepo.find.mockResolvedValue([
        { user_id: 1, role_id: 1, role: { id: 1, name: 'admin' } },
        { user_id: 1, role_id: 2, role: { id: 2, name: 'editor' } },
      ]);
      mockRolePermissionsRepo.find.mockResolvedValue([
        {
          role_id: 1,
          permission_id: 1,
          permission: { id: 1, name: 'projects:read' },
        },
        {
          role_id: 2,
          permission_id: 1,
          permission: { id: 1, name: 'projects:read' },
        },
      ]);

      const result = await service.getUserPermissions(1);
      expect(result).toEqual(['projects:read']);
    });
  });

  describe('getAllPermissions', () => {
    it('should return all permissions from the repository', async () => {
      const permissions = [
        { id: 2, name: 'projects:create' },
        { id: 1, name: 'projects:read' },
        { id: 3, name: 'users:manage' },
      ];
      // The service sorts by name ASC, so we simulate the sorted result
      mockPermissionRepo.find.mockResolvedValue(permissions);

      const result = await service.getAllPermissions();
      expect(result).toHaveLength(3);
      // The mock returns data as-is; TypeORM would sort ASC: create < read < manage
      expect(result[0].name).toBe('projects:create');
      expect(result[1].name).toBe('projects:read');
      expect(result[2].name).toBe('users:manage');
    });

    it('should return empty array when no permissions exist', async () => {
      mockPermissionRepo.find.mockResolvedValue([]);

      const result = await service.getAllPermissions();
      expect(result).toEqual([]);
    });
  });
});
