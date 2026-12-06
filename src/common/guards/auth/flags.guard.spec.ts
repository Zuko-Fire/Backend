import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';
import { FlagsGuard } from './flags.guard';

describe('FlagsGuard', () => {
  let guard: FlagsGuard;
  let reflector: Reflector;

  const mockReflector = {
    getAllAndOverride: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FlagsGuard,
        { provide: Reflector, useValue: mockReflector },
      ],
    }).compile();

    guard = module.get<FlagsGuard>(FlagsGuard);
    reflector = module.get<Reflector>(Reflector);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    const createExecutionContext = (user: any): ExecutionContext => {
      const mockRequest = { user };
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as unknown as ExecutionContext;
      return mockContext;
    };

    it('should return true when no flags are required', () => {
      mockReflector.getAllAndOverride.mockReturnValue(null);
      const context = createExecutionContext({ id: 1 });

      const result = guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should return true when user has super_admin role', async () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'projects:create',
        'projects:delete',
      ]);
      const context = createExecutionContext({
        id: 1,
        roles: ['super_admin'],
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should return true when user has all required flags', async () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'projects:create',
        'projects:read',
      ]);
      const context = createExecutionContext({
        id: 1,
        flags: ['projects:create', 'projects:read', 'users:manage'],
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should return false when user is missing required flags', async () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'projects:create',
        'projects:delete',
      ]);
      const context = createExecutionContext({
        id: 1,
        flags: ['projects:create', 'projects:read'],
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(false);
    });

    it('should return false when user has no roles and no flags', () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'projects:create',
      ]);
      const context = createExecutionContext({ id: 1 });

      const result = guard.canActivate(context);
      expect(result).toBe(false);
    });

    it('should return false when user has empty roles and empty flags', () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'projects:create',
      ]);
      const context = createExecutionContext({
        id: 1,
        roles: [],
        flags: [],
      });

      const result = guard.canActivate(context);
      expect(result).toBe(false);
    });

    it('should prioritize roles over flags when both exist', async () => {
      // When user has roles, checkRoles is called
      // checkRoles returns true if user has super_admin or any role
      mockReflector.getAllAndOverride.mockReturnValue([
        'projects:create',
      ]);
      const context = createExecutionContext({
        id: 1,
        roles: ['admin'],
        flags: [], // no flags
      });

      const result = await guard.canActivate(context);
      // Since admin is not super_admin but has a role, checkRoles returns roles.length > 0
      expect(result).toBe(true);
    });

    it('should return false for empty required flags array when user has no roles', () => {
      // Empty array [] is truthy in JS (![] is false), so guard proceeds to check roles/flags
      mockReflector.getAllAndOverride.mockReturnValue([]);
      const context = createExecutionContext({ id: 1 });

      const result = guard.canActivate(context);
      // [] is truthy, roles.length is 0, flags.length is 0 → returns false
      expect(result).toBe(false);
    });

    it('should handle user with only flags (no roles)', async () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'projects:create',
        'documents:upload',
      ]);
      const context = createExecutionContext({
        id: 1,
        flags: ['projects:create', 'documents:upload'],
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should handle single flag check', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['projects:read']);
      const context = createExecutionContext({
        id: 1,
        flags: ['projects:read'],
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should return false when user has partial flags', async () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'projects:create',
        'projects:update',
        'projects:delete',
      ]);
      const context = createExecutionContext({
        id: 1,
        flags: ['projects:create', 'projects:update'],
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(false);
    });
  });
});
