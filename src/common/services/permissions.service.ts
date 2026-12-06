import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Permission } from 'src/modules/users/entities/permission.entity';
import { RolePermissions } from 'src/modules/users/entities/role-permissions.entity';
import { UserRoles } from 'src/modules/users/entities/user-roles.entity';

/**
 * Сервис для проверки и управления permission flags.
 * Позволяет проверять права на основе:
 * 1. Ролей пользователя (через role_permissions)
 * 2. Прямых флагов пользователя
 */
@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private permissionRepo: Repository<Permission>,
    @InjectRepository(RolePermissions)
    private rolePermissionsRepo: Repository<RolePermissions>,
    @InjectRepository(UserRoles)
    private userRolesRepo: Repository<UserRoles>,
  ) {}

  /**
   * Проверяет, имеет ли пользователь указанный permission
   */
  async hasPermission(userId: number, permission: string): Promise<boolean> {
    const userRoles = await this.userRolesRepo.find({
      where: { user_id: userId },
      relations: ['role'],
    });

    if (!userRoles.length) {
      return false;
    }

    const roleIds = userRoles.map((ur) => ur.role_id);

    const rolePermissions = await this.rolePermissionsRepo.find({
      where: { role_id: In(roleIds) },
      relations: ['permission'],
    });

    const permissionNames = rolePermissions.map((rp) => rp.permission.name);

    return permissionNames.includes(permission);
  }

  /**
   * Проверяет, имеет ли пользователь хотя бы один из указанных permissions
   */
  async hasAnyPermission(
    userId: number,
    permissions: string[],
  ): Promise<boolean> {
    const userRoles = await this.userRolesRepo.find({
      where: { user_id: userId },
      relations: ['role'],
    });

    const hasSuperAdmin = userRoles.some(
      (ur) => ur.role.name === 'super_admin',
    );
    if (hasSuperAdmin) return true;

    const roleIds = userRoles.map((ur) => ur.role_id);

    const rolePermissions = await this.rolePermissionsRepo.find({
      where: { role_id: In(roleIds) },
      relations: ['permission'],
    });

    const permissionNames = rolePermissions.map((rp) => rp.permission.name);

    return permissions.some((p) => permissionNames.includes(p));
  }

  /**
   * Проверяет, имеет ли пользователь ВСЕ указанные permissions
   */
  async hasAllPermissions(
    userId: number,
    permissions: string[],
  ): Promise<boolean> {
    const userRoles = await this.userRolesRepo.find({
      where: { user_id: userId },
      relations: ['role'],
    });

    const hasSuperAdmin = userRoles.some(
      (ur) => ur.role.name === 'super_admin',
    );
    if (hasSuperAdmin) return true;

    const roleIds = userRoles.map((ur) => ur.role_id);

    const rolePermissions = await this.rolePermissionsRepo.find({
      where: { role_id: In(roleIds) },
      relations: ['permission'],
    });

    const permissionNames = rolePermissions.map((rp) => rp.permission.name);

    return permissions.every((p) => permissionNames.includes(p));
  }

  /**
   * Получает все permissions пользователя
   */
  async getUserPermissions(userId: number): Promise<string[]> {
    const userRoles = await this.userRolesRepo.find({
      where: { user_id: userId },
      relations: ['role'],
    });

    if (!userRoles.length) {
      return [];
    }

    const roleIds = userRoles.map((ur) => ur.role_id);

    const rolePermissions = await this.rolePermissionsRepo.find({
      where: { role_id: In(roleIds) },
      relations: ['permission'],
    });

    return [...new Set(rolePermissions.map((rp) => rp.permission.name))];
  }

  /**
   * Получает словарь всех permissions
   */
  async getAllPermissions(): Promise<{ id: number; name: string }[]> {
    return this.permissionRepo.find({ order: { name: 'ASC' } });
  }

  // ==================== Permissions CRUD ====================

  /**
   * Создаёт новый permission в словаре
   */
  async createPermission(name: string): Promise<Permission> {
    // Check if permission with this name already exists
    const existing = await this.permissionRepo.findOne({
      where: { name },
    });
    if (existing) {
      throw new ConflictException(`Permission "${name}" already exists`);
    }

    const permission = this.permissionRepo.create({ name });
    return this.permissionRepo.save(permission);
  }

  /**
   * Редактирует существующий permission
   */
  async updatePermission(
    id: number,
    newName: string,
  ): Promise<Permission> {
    const permission = await this.permissionRepo.findOne({ where: { id } });
    if (!permission) {
      throw new NotFoundException(`Permission with id ${id} not found`);
    }

    // Check if new name already exists (different from current)
    const existing = await this.permissionRepo.findOne({
      where: { name: newName },
    });
    if (existing && existing.id !== id) {
      throw new ConflictException(`Permission "${newName}" already exists`);
    }

    permission.name = newName;
    return this.permissionRepo.save(permission);
  }

  /**
   * Удаляет permission из словаря
   */
  async deletePermission(id: number): Promise<void> {
    const permission = await this.permissionRepo.findOne({ where: { id } });
    if (!permission) {
      throw new NotFoundException(`Permission with id ${id} not found`);
    }

    // Remove from role_permissions first (cascade)
    await this.rolePermissionsRepo.delete({ permission_id: id });
    // Delete the permission
    await this.permissionRepo.delete(id);
  }
}
