import { Repository } from 'typeorm';
import { AppDataSource } from '../config/database';
import { Role } from '../entities/Role';
import { AppError } from '../utils/AppError';
import { TenantService } from './TenantService';

export interface CreateRoleDto {
  name: string;
  code: string;
  tenantId: string;
  permissions?: Record<string, any>;
  description?: string;
}

export interface UpdateRoleDto {
  name?: string;
  permissions?: Record<string, any>;
  description?: string;
}

export class RoleService {
  private roleRepository: Repository<Role>;
  private tenantService: TenantService;

  constructor() {
    this.roleRepository = AppDataSource.getRepository(Role);
    this.tenantService = new TenantService();
  }

  async createRole(dto: CreateRoleDto): Promise<Role> {
    // Validate tenant exists
    await this.tenantService.getTenantById(dto.tenantId);

    // Check if role code already exists for this tenant
    const existingRole = await this.roleRepository.findOne({
      where: { code: dto.code, tenantId: dto.tenantId },
    });

    if (existingRole) {
      throw new AppError('Role code already exists for this tenant', 400);
    }

    const role = this.roleRepository.create({
      name: dto.name,
      code: dto.code,
      tenantId: dto.tenantId,
      permissions: dto.permissions || {},
      description: dto.description || null,
    });

    return await this.roleRepository.save(role);
  }

  async getRoleById(id: string): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['tenant'],
    });

    if (!role) {
      throw new AppError('Role not found', 404);
    }

    return role;
  }

  async updateRole(id: string, dto: UpdateRoleDto): Promise<Role> {
    const role = await this.getRoleById(id);

    if (dto.name !== undefined) role.name = dto.name;
    if (dto.permissions !== undefined) role.permissions = dto.permissions;
    if (dto.description !== undefined) role.description = dto.description;

    return await this.roleRepository.save(role);
  }

  async deleteRole(id: string): Promise<void> {
    const role = await this.getRoleById(id);
    await this.roleRepository.remove(role);
  }

  async listRoles(options?: {
    tenantId?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ roles: Role[]; total: number }> {
    const queryBuilder = this.roleRepository.createQueryBuilder('role');

    if (options?.tenantId !== undefined) {
      queryBuilder.andWhere('role.tenantId = :tenantId', {
        tenantId: options.tenantId,
      });
    }

    const total = await queryBuilder.getCount();

    queryBuilder.orderBy('role.createdAt', 'DESC');

    if (options?.limit) {
      queryBuilder.limit(options.limit);
    }

    if (options?.offset) {
      queryBuilder.offset(options.offset);
    }

    const roles = await queryBuilder.getMany();

    return { roles, total };
  }
}
