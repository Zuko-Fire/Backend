import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RefreshToken } from './entities/refresh-token.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';

const mockJwtService = {
  sign: jest.fn((payload) => `signed(${JSON.stringify(payload)})`),
  verify: jest.fn((token) => {
    // simple reversible encoding used in tests
    if (token.startsWith('valid:')) {
      return JSON.parse(token.slice(6));
    }
    if (token.startsWith('reset:')) {
      return JSON.parse(token.slice(6));
    }
    throw new Error('invalid');
  }),
};

const mockUsersService = {
  findByUsername: jest.fn(),
  validatePassword: jest.fn(),
  findById: jest.fn(),
  hashPassword: jest.fn(),
  create: jest.fn(),
  ['userRepo']: {
    update: jest.fn(),
  },
};

const mockRefreshTokenRepo = {
  save: jest.fn(),
  findOne: jest.fn(),
  query: jest.fn(),
};

const mockPasswordResetTokenRepo = {
  save: jest.fn(),
  findOne: jest.fn(),
};

const mockConfigService = {
  get: jest.fn((key: string) => {
    const config: Record<string, string | undefined> = {
      COOKIE_DOMAIN: 'localhost',
    };
    return config[key];
  }),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    // ensure mocks have default behaviour each run
    mockJwtService.sign.mockImplementation(
      (p) => `signed(${JSON.stringify(p)})`,
    );
    mockJwtService.verify.mockImplementation((token) => {
      if (token.startsWith('valid:')) {
        return JSON.parse(token.slice(6));
      }
      if (token.startsWith('reset:')) {
        return JSON.parse(token.slice(6));
      }
      throw new Error('invalid');
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: mockJwtService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: ConfigService, useValue: mockConfigService },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: mockRefreshTokenRepo,
        },
        {
          provide: getRepositoryToken(PasswordResetToken),
          useValue: mockPasswordResetTokenRepo,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('returns user dto when credentials ok', async () => {
      const user = { id: 1, email: 'a', password: 'b' };
      mockUsersService.findByUsername.mockResolvedValue(user);
      mockUsersService.validatePassword.mockResolvedValue(true);
      const result = await service.validateUser('a', 'b');
      expect(result).toEqual({ id: 1, email: 'a' });
    });

    it('returns null when no user', async () => {
      mockUsersService.findByUsername.mockResolvedValue(null);
      const result = await service.validateUser('a', 'b');
      expect(result).toBeNull();
    });

    it('returns null on error', async () => {
      mockUsersService.findByUsername.mockRejectedValue(new Error('boom'));
      const result = await service.validateUser('a', 'b');
      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    it('signs tokens and saves refresh', async () => {
      const dto = { id: 2, name: 'n', roles: ['r'] };
      const mockRes = { cookie: jest.fn() } as any;
      mockRefreshTokenRepo.save.mockResolvedValue({});
      mockRefreshTokenRepo.query.mockResolvedValue({});
      const result = await service.login(dto as any, mockRes);
      expect(result.access_token).toContain('signed');
      expect(result.user).toBeDefined();
      // saveRefreshToken uses query (upsert SQL), not save
      expect(mockRefreshTokenRepo.query).toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('throws on missing fields', async () => {
      const mockRes = { cookie: jest.fn() } as any;
      await expect(service.register({} as any, mockRes)).rejects.toThrow();
    });
    it('creates user and returns tokens', async () => {
      const mockRes = { cookie: jest.fn() } as any;
      mockUsersService.findByUsername.mockResolvedValue(null);
      mockUsersService.hashPassword.mockResolvedValue('h');
      mockUsersService.create.mockResolvedValue({
        id: 3,
        name: 'X',
        email: 'e',
        roles: [],
        password: 'h',
      });
      mockRefreshTokenRepo.save.mockResolvedValue({});
      mockRefreshTokenRepo.query.mockResolvedValue({});
      const res = await service.register({
        email: 'e',
        password: 'p',
        name: 'X',
      } as any, mockRes);
      expect(res.access_token).toBeDefined();
      expect(res.user).toBeDefined();
    });
  });

  describe('refreshToken', () => {
    const goodToken = 'valid:' + JSON.stringify({ sub: 4, name: 'n', roles: [] });
    it('throws when verify fails', async () => {
      const mockRes = { cookie: jest.fn() } as any;
      const mockReq = { headers: { cookie: 'refreshtoken=bad' } } as any;
      await expect(service.refreshToken(mockRes, mockReq)).rejects.toThrow();
    });
    it('throws when not in db', async () => {
      const mockRes = { cookie: jest.fn() } as any;
      const mockReq = { headers: { cookie: 'refreshtoken=' + goodToken } } as any;
      mockRefreshTokenRepo.findOne.mockResolvedValue(null);
      await expect(service.refreshToken(mockRes, mockReq)).rejects.toThrow();
    });
    it('throws when expired', async () => {
      const mockRes = { cookie: jest.fn() } as any;
      const mockReq = { headers: { cookie: 'refreshtoken=' + goodToken } } as any;
      mockRefreshTokenRepo.findOne.mockResolvedValue({
        expiresAt: new Date(0),
        revoked: false,
      });
      await expect(service.refreshToken(mockRes, mockReq)).rejects.toThrow();
    });
    it('works when valid', async () => {
      const now = new Date();
      mockRefreshTokenRepo.findOne.mockResolvedValue({
        expiresAt: new Date(now.getTime() + 10000),
        revoked: false,
        save: jest.fn(),
      });
      mockUsersService.findById.mockResolvedValue({
        id: 4,
        name: 'n',
        roles: [],
      });
      mockRefreshTokenRepo.save.mockResolvedValue({});
      const mockRes = { cookie: jest.fn() } as any;
      // COOKIE_NAME is 'refreshtoken', not 'refresh_token'
      const mockReq = { headers: { cookie: 'refreshtoken=' + goodToken } } as any;
      const out = await service.refreshToken(mockRes, mockReq);
      expect(out.access_token).toBeDefined();
    });
  });

  // ==================== Password Reset ====================

  describe('forgotPassword', () => {
    it('should return message when user not found', async () => {
      mockUsersService.findByUsername.mockResolvedValue(null);

      const result = await service.forgotPassword('nonexistent@example.com');

      expect(result).toEqual(
        expect.objectContaining({
          message: expect.stringContaining('Если пользователь'),
        }),
      );
      expect(mockJwtService.sign).not.toHaveBeenCalled();
      expect(mockPasswordResetTokenRepo.save).not.toHaveBeenCalled();
    });

    it('should generate password and token when user exists', async () => {
      const user = {
        id: 1,
        email: 'test@example.com',
        name: 'Test User',
      };
      mockUsersService.findByUsername.mockResolvedValue(user);
      mockUsersService['userRepo'].update.mockResolvedValue({ affected: 1 });
      mockPasswordResetTokenRepo.save.mockResolvedValue({});

      const result = await service.forgotPassword('test@example.com');

      expect(result.newPassword).toBeDefined();
      expect(typeof result.newPassword).toBe('string');
      expect(result.newPassword.length).toBe(12);
      expect(result.resetToken).toBeDefined();
      expect(result.resetToken).toContain('signed');
      expect(mockPasswordResetTokenRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          used: false,
        }),
      );
      expect(mockUsersService['userRepo'].update).toHaveBeenCalledWith(1, {
        password: expect.any(String),
      });
    });

    it('should generate a password with uppercase, lowercase and digits', async () => {
      const user = { id: 1, email: 'test@example.com' };
      mockUsersService.findByUsername.mockResolvedValue(user);
      mockUsersService['userRepo'].update.mockResolvedValue({ affected: 1 });
      mockPasswordResetTokenRepo.save.mockResolvedValue({});

      const result = await service.forgotPassword('test@example.com');

      expect(/[A-Z]/.test(result.newPassword!)).toBe(true);
      expect(/[a-z]/.test(result.newPassword!)).toBe(true);
      expect(/[0-9]/.test(result.newPassword!)).toBe(true);
    });
  });

  describe('resetPassword', () => {
    it('should throw when token is invalid', async () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error('invalid');
      });

      await expect(
        service.resetPassword('invalid-token', 'newPassword123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when token type is not password-reset', async () => {
      mockJwtService.verify.mockReturnValue({
        sub: 1,
        email: 'test@example.com',
        type: 'access',
      });

      await expect(
        service.resetPassword('reset:abc', 'newPassword123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when token not found in DB', async () => {
      mockJwtService.verify.mockReturnValue({
        sub: 1,
        email: 'test@example.com',
        type: 'password-reset',
      });
      mockPasswordResetTokenRepo.findOne.mockResolvedValue(null);

      await expect(
        service.resetPassword('reset:abc', 'newPassword123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when token is already used', async () => {
      mockJwtService.verify.mockReturnValue({
        sub: 1,
        email: 'test@example.com',
        type: 'password-reset',
      });
      // findOne with where: { token, used: false } returns null when token is already used
      mockPasswordResetTokenRepo.findOne.mockResolvedValue(null);

      await expect(
        service.resetPassword('reset:abc', 'newPassword123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when token is expired', async () => {
      mockJwtService.verify.mockReturnValue({
        sub: 1,
        email: 'test@example.com',
        type: 'password-reset',
      });
      mockPasswordResetTokenRepo.findOne.mockResolvedValue({
        token: 'abc',
        used: false,
        expiresAt: new Date(0),
      });

      await expect(
        service.resetPassword('reset:abc', 'newPassword123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should successfully reset password', async () => {
      const now = new Date();
      const savedToken = {
        token: 'abc',
        used: false,
        expiresAt: new Date(now.getTime() + 3600000),
        userId: 1,
      };
      mockJwtService.verify.mockReturnValue({
        sub: 1,
        email: 'test@example.com',
        type: 'password-reset',
      });
      mockPasswordResetTokenRepo.findOne.mockResolvedValue(savedToken);
      mockPasswordResetTokenRepo.save.mockResolvedValue(savedToken);
      mockUsersService['userRepo'].update.mockResolvedValue({ affected: 1 });

      const result = await service.resetPassword('reset:abc', 'newPassword123');

      expect(result).toEqual({ message: 'Пароль успешно изменён' });
      expect(mockUsersService['userRepo'].update).toHaveBeenCalledWith(1, {
        password: expect.any(String),
      });
      expect(mockPasswordResetTokenRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ used: true }),
      );
    });
  });
});
