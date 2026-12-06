import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ForgotPasswordDto } from './dto/ForgotPasswordDto';
import { ResetPasswordDto } from './dto/ResetPasswordDto';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    login: jest.fn(),
    register: jest.fn(),
    refreshToken: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ==================== forgotPassword ====================

  describe('forgotPassword', () => {
    it('should call authService.forgotPassword with correct email', async () => {
      const dto: ForgotPasswordDto = { email: 'user@example.com' };
      const result = {
        message: 'Новый пароль сгенерирован. Проверьте email.',
        newPassword: 'aB3xK9mPq2Lw',
        resetToken: 'reset-token-123',
      };
      mockAuthService.forgotPassword.mockResolvedValue(result);

      const response = await controller.forgotPassword(dto);

      expect(response).toEqual(result);
      expect(mockAuthService.forgotPassword).toHaveBeenCalledWith('user@example.com');
    });

    it('should handle user not found gracefully', async () => {
      const dto: ForgotPasswordDto = { email: 'nonexistent@example.com' };
      const result = {
        message: 'Если пользователь с таким email найден, на него будет отправлен новый пароль',
      };
      mockAuthService.forgotPassword.mockResolvedValue(result);

      const response = await controller.forgotPassword(dto);

      expect(response).toEqual(result);
      expect(mockAuthService.forgotPassword).toHaveBeenCalledWith('nonexistent@example.com');
    });

    it('should handle different email formats', async () => {
      const dto: ForgotPasswordDto = { email: 'test.user+tag@domain.co.uk' };
      const result = {
        message: 'Новый пароль сгенерирован. Проверьте email.',
        newPassword: 'xK9mPq2Lw3aB',
        resetToken: 'reset-token-456',
      };
      mockAuthService.forgotPassword.mockResolvedValue(result);

      const response = await controller.forgotPassword(dto);

      expect(response.newPassword).toBeDefined();
      expect(typeof response.newPassword).toBe('string');
      expect(response.newPassword.length).toBe(12);
    });
  });

  // ==================== resetPassword ====================

  describe('resetPassword', () => {
    it('should call authService.resetPassword with correct token and password', async () => {
      const dto: ResetPasswordDto = {
        token: 'reset-token-123',
        newPassword: 'newSecurePassword123',
      };
      const result = { message: 'Пароль успешно изменён' };
      mockAuthService.resetPassword.mockResolvedValue(result);

      const response = await controller.resetPassword(dto);

      expect(response).toEqual(result);
      expect(mockAuthService.resetPassword).toHaveBeenCalledWith(
        'reset-token-123',
        'newSecurePassword123',
      );
    });

    it('should handle short password', async () => {
      const dto: ResetPasswordDto = {
        token: 'reset-token-123',
        newPassword: 'short',
      };
      const result = { message: 'Пароль успешно изменён' };
      mockAuthService.resetPassword.mockResolvedValue(result);

      const response = await controller.resetPassword(dto);

      expect(response).toEqual(result);
      expect(mockAuthService.resetPassword).toHaveBeenCalledWith(
        'reset-token-123',
        'short',
      );
    });

    it('should handle long password', async () => {
      const dto: ResetPasswordDto = {
        token: 'reset-token-123',
        newPassword: 'a'.repeat(100),
      };
      const result = { message: 'Пароль успешно изменён' };
      mockAuthService.resetPassword.mockResolvedValue(result);

      const response = await controller.resetPassword(dto);

      expect(response).toEqual(result);
      expect(mockAuthService.resetPassword).toHaveBeenCalledWith(
        'reset-token-123',
        'a'.repeat(100),
      );
    });

    it('should return success message on successful reset', async () => {
      const dto: ResetPasswordDto = {
        token: 'valid-reset-token',
        newPassword: 'myNewPassword123',
      };
      const result = { message: 'Пароль успешно изменён' };
      mockAuthService.resetPassword.mockResolvedValue(result);

      const response = await controller.resetPassword(dto);

      expect(response.message).toBe('Пароль успешно изменён');
    });
  });
});
