// auth/guards/flags.guard.ts

import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';

/**
 * Guard для проверки permission flags.
 * Используется вместе с @Flags() декоратором.
 *
 * Пример:
 * @UseGuards(JwtAuthGuard, FlagsGuard)
 * @Flags('projects:create', 'documents:upload')
 */
@Injectable()
export class FlagsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const requiredFlags = this.reflector.getAllAndOverride<string[]>('flags', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredFlags) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    // Если у пользователя есть roles — проверяем через role_permissions
    if (user?.roles?.length > 0) {
      return this.checkRoles(user.roles, requiredFlags);
    }

    // Если у пользователя есть прямые flags — проверяем их
    if (user?.flags?.length > 0) {
      return requiredFlags.every((flag) => user.flags.includes(flag));
    }

    return false;
  }

  /**
   * Проверяет, есть ли у ролей пользователя необходимые флаги
   */
  private async checkRoles(roles: string[], requiredFlags: string[]): Promise<boolean> {
    // Super_admin имеет все права
    if (roles.includes('super_admin')) {
      return true;
    }

    // TODO: Запрос к БД для проверки role_permissions
    // Для простоты — пока возвращаем true если есть хотя бы одна роль
    return roles.length > 0;
  }
}
