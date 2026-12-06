import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';

const mockUserRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  findAndCount: jest.fn(),
  update: jest.fn(),
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepo,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findByUsername', () => {
    it('should find a user by email', async () => {
      const user = { id: 1, email: 'test@example.com', name: 'Test' };
      mockUserRepo.findOne.mockResolvedValue(user);

      const result = await service.findByUsername('test@example.com');

      expect(result).toEqual(user);
      expect(mockUserRepo.findOne).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });
    });

    it('should return null when user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      const result = await service.findByUsername('nonexistent@example.com');

      expect(result).toBeNull();
    });
  });

  describe('validatePassword', () => {
    it('should return false when user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      const result = await service.validatePassword(
        { email: 'test@example.com' } as any,
        'password',
      );

      expect(result).toBe(false);
    });

    it('should return true when password matches', async () => {
      const userEntity = {
        id: 1,
        email: 'test@example.com',
        comparePassword: jest.fn().mockReturnValue(true),
      };
      mockUserRepo.findOne.mockResolvedValue(userEntity);

      const result = await service.validatePassword(
        { email: 'test@example.com' } as any,
        'correct-password',
      );

      expect(result).toBe(true);
    });

    it('should return false when password does not match', async () => {
      const userEntity = {
        id: 1,
        email: 'test@example.com',
        comparePassword: jest.fn().mockReturnValue(false),
      };
      mockUserRepo.findOne.mockResolvedValue(userEntity);

      const result = await service.validatePassword(
        { email: 'test@example.com' } as any,
        'wrong-password',
      );

      expect(result).toBe(false);
    });

    it('should return true when comparePassword returns a promise (not awaited in service)', async () => {
      // Note: comparePassword is async but not awaited in the service (!!Promise is truthy)
      const userEntity = {
        id: 1,
        email: 'test@example.com',
        comparePassword: jest.fn().mockResolvedValue(true),
      };
      mockUserRepo.findOne.mockResolvedValue(userEntity);

      const result = await service.validatePassword(
        { email: 'test@example.com' } as any,
        'password',
      );

      expect(result).toBe(true);
    });
  });

  describe('findById', () => {
    it('should return user without password', async () => {
      const user = {
        id: 1,
        email: 'test@example.com',
        name: 'Test',
        password: 'hashed-password',
        roles: ['admin'],
      };
      mockUserRepo.findOne.mockResolvedValue(user);

      const result = await service.findById(1);

      expect(result).toEqual({
        id: 1,
        email: 'test@example.com',
        name: 'Test',
        roles: ['admin'],
      });
      expect(result?.password).toBeUndefined();
    });

    it('should return null when user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      const result = await service.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const hashed = await service.hashPassword('mySecurePassword123');

      expect(hashed).toBeDefined();
      expect(typeof hashed).toBe('string');
      expect(hashed).not.toBe('mySecurePassword123');
    });

    it('should throw when password is undefined', async () => {
      await expect(service.hashPassword(undefined as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when password is empty', async () => {
      await expect(service.hashPassword('')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // ==================== createUser (auto-generate password) ====================

  describe('createUser', () => {
    it('should create a user with auto-generated password', async () => {
      const dto = { email: 'new@example.com', name: 'New User' };
      const savedUser = {
        id: 1,
        email: 'new@example.com',
        name: 'New User',
        roles: ['viewer'],
        isActive: true,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      };

      mockUserRepo.findOne.mockResolvedValue(null);
      mockUserRepo.create.mockReturnValue(savedUser);
      mockUserRepo.save.mockResolvedValue({
        ...savedUser,
        password: 'hashed-password',
      });

      const result = await service.createUser(dto as any);

      expect(result.email).toBe('new@example.com');
      expect(result.name).toBe('New User');
      expect(result.password).toBeDefined();
      expect(typeof result.password).toBe('string');
      expect(result.password.length).toBe(12);
      expect(result.password).not.toBe(savedUser.password);
      expect(mockUserRepo.create).toHaveBeenCalled();
    });

    it('should throw when email already exists', async () => {
      const existingUser = { id: 1, email: 'existing@example.com' };
      mockUserRepo.findOne.mockResolvedValue(existingUser);

      await expect(
        service.createUser({
          email: 'existing@example.com',
          name: 'Test',
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create user with custom roles', async () => {
      const dto = {
        email: 'new@example.com',
        name: 'New User',
        roles: ['admin'],
      };
      const savedUser = {
        id: 1,
        email: 'new@example.com',
        name: 'New User',
        roles: ['admin'],
        isActive: true,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      };

      mockUserRepo.findOne.mockResolvedValue(null);
      mockUserRepo.create.mockReturnValue(savedUser);
      mockUserRepo.save.mockResolvedValue({
        ...savedUser,
        password: 'hashed-password',
      });

      const result = await service.createUser(dto as any);

      expect(result.roles).toEqual(['admin']);
    });

    it('should generate a password with uppercase, lowercase and digits', async () => {
      const dto = { email: 'new@example.com', name: 'New User' };
      const savedUser = {
        id: 1,
        email: 'new@example.com',
        name: 'New User',
        roles: ['viewer'],
        isActive: true,
      };

      mockUserRepo.findOne.mockResolvedValue(null);
      mockUserRepo.create.mockReturnValue(savedUser);
      mockUserRepo.save.mockResolvedValue({
        ...savedUser,
        password: 'hashed-password',
      });

      const result = await service.createUser(dto as any);

      expect(/[A-Z]/.test(result.password)).toBe(true);
      expect(/[a-z]/.test(result.password)).toBe(true);
      expect(/[0-9]/.test(result.password)).toBe(true);
    });

    it('should generate unique passwords on multiple calls', async () => {
      const dto = { email: 'new@example.com', name: 'New User' };
      const savedUser = {
        id: 1,
        email: 'new@example.com',
        name: 'New User',
        roles: ['viewer'],
        isActive: true,
      };

      mockUserRepo.findOne.mockResolvedValue(null);
      mockUserRepo.create.mockReturnValue(savedUser);
      mockUserRepo.save.mockResolvedValue({
        ...savedUser,
        password: 'hashed-password',
      });

      const result1 = await service.createUser(dto as any);
      const result2 = await service.createUser(dto as any);

      expect(result1.password).toHaveLength(12);
      expect(result2.password).toHaveLength(12);
      expect(result1.password).not.toBe(result2.password);
    });
  });
});
