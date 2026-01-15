import { Repository } from 'typeorm';
import { AppDataSource } from '../config/database';
import { Tenant, TenantLevel, TenantStatus } from '../entities/Tenant';
import { AppError } from '../utils/AppError';

export interface CreateTenantDto {
  name: string;
  code: string;
  level: TenantLevel;
  parentId?: string;
  description?: string;
  settings?: Record<string, any>;
  quota?: Record<string, any>;
}

export interface UpdateTenantDto {
  name?: string;
  description?: string;
  status?: TenantStatus;
  settings?: Record<string, any>;
  quota?: Record<string, any>;
}

export class TenantService {
  private tenantRepository: Repository<Tenant>;

  constructor() {
    this.tenantRepository = AppDataSource.getRepository(Tenant);
  }

  async createTenant(dto: CreateTenantDto): Promise<Tenant> {
    // Validate tenant level and parent
    if (dto.level === TenantLevel.PLATFORM && dto.parentId) {
      throw new AppError('Platform level tenant cannot have a parent', 400);
    }

    if (dto.level !== TenantLevel.PLATFORM && !dto.parentId) {
      throw new AppError('Non-platform tenant must have a parent', 400);
    }

    // Check if code already exists
    const existingTenant = await this.tenantRepository.findOne({
      where: { code: dto.code },
    });

    if (existingTenant) {
      throw new AppError('Tenant code already exists', 400);
    }

    // Validate parent if provided
    let parent: Tenant | null = null;
    if (dto.parentId) {
      parent = await this.tenantRepository.findOne({
        where: { id: dto.parentId },
      });

      if (!parent) {
        throw new AppError('Parent tenant not found', 404);
      }

      // Validate parent can have children
      if (!parent.canHaveChildren()) {
        throw new AppError('Parent tenant cannot have children', 400);
      }

      // Validate child level is correct
      const allowedChildLevel = parent.getAllowedChildLevel();
      if (allowedChildLevel !== dto.level) {
        throw new AppError(
          `Parent tenant can only have children of level ${allowedChildLevel}`,
          400
        );
      }
    }

    // Create tenant
    const tenant = this.tenantRepository.create({
      name: dto.name,
      code: dto.code,
      level: dto.level,
      parentId: dto.parentId || null,
      description: dto.description || null,
      settings: dto.settings || null,
      quota: dto.quota || null,
      status: TenantStatus.ACTIVE,
    });

    return await this.tenantRepository.save(tenant);
  }

  async getTenantById(id: string): Promise<Tenant> {
    const tenant = await this.tenantRepository.findOne({
      where: { id },
      relations: ['parent'],
    });

    if (!tenant) {
      throw new AppError('Tenant not found', 404);
    }

    return tenant;
  }

  async getTenantByCode(code: string): Promise<Tenant | null> {
    return await this.tenantRepository.findOne({
      where: { code },
      relations: ['parent'],
    });
  }

  async updateTenant(id: string, dto: UpdateTenantDto): Promise<Tenant> {
    const tenant = await this.getTenantById(id);

    if (dto.name !== undefined) tenant.name = dto.name;
    if (dto.description !== undefined) tenant.description = dto.description;
    if (dto.status !== undefined) tenant.status = dto.status;
    if (dto.settings !== undefined) tenant.settings = dto.settings;
    if (dto.quota !== undefined) tenant.quota = dto.quota;

    return await this.tenantRepository.save(tenant);
  }

  async deleteTenant(id: string): Promise<void> {
    const tenant = await this.getTenantById(id);

    // Check if tenant has children
    const children = await this.tenantRepository.count({
      where: { parentId: id },
    });

    if (children > 0) {
      throw new AppError('Cannot delete tenant with children', 400);
    }

    await this.tenantRepository.remove(tenant);
  }

  async getChildren(parentId: string): Promise<Tenant[]> {
    return await this.tenantRepository.find({
      where: { parentId },
      order: { createdAt: 'DESC' },
    });
  }

  async getTenantTree(rootId?: string): Promise<Tenant[]> {
    const whereCondition = rootId ? { id: rootId } : { level: TenantLevel.PLATFORM };

    const roots = await this.tenantRepository.find({
      where: whereCondition,
    });

    for (const root of roots) {
      await this.loadChildren(root);
    }

    return roots;
  }

  private async loadChildren(tenant: Tenant): Promise<void> {
    const children = await this.tenantRepository.find({
      where: { parentId: tenant.id },
    });

    tenant.children = children;

    for (const child of children) {
      await this.loadChildren(child);
    }
  }

  async listTenants(options?: {
    level?: TenantLevel;
    parentId?: string;
    status?: TenantStatus;
    limit?: number;
    offset?: number;
  }): Promise<{ tenants: Tenant[]; total: number }> {
    const queryBuilder = this.tenantRepository.createQueryBuilder('tenant');

    if (options?.level !== undefined) {
      queryBuilder.andWhere('tenant.level = :level', { level: options.level });
    }

    if (options?.parentId !== undefined) {
      queryBuilder.andWhere('tenant.parentId = :parentId', {
        parentId: options.parentId,
      });
    }

    if (options?.status !== undefined) {
      queryBuilder.andWhere('tenant.status = :status', {
        status: options.status,
      });
    }

    const total = await queryBuilder.getCount();

    queryBuilder.orderBy('tenant.createdAt', 'DESC');

    if (options?.limit) {
      queryBuilder.limit(options.limit);
    }

    if (options?.offset) {
      queryBuilder.offset(options.offset);
    }

    const tenants = await queryBuilder.getMany();

    return { tenants, total };
  }

  async getAncestors(tenantId: string): Promise<Tenant[]> {
    const ancestors: Tenant[] = [];
    let currentTenant = await this.getTenantById(tenantId);

    while (currentTenant.parentId) {
      const parent = await this.getTenantById(currentTenant.parentId);
      ancestors.push(parent);
      currentTenant = parent;
    }

    return ancestors;
  }

  async getDescendants(tenantId: string): Promise<Tenant[]> {
    const descendants: Tenant[] = [];
    await this.collectDescendants(tenantId, descendants);
    return descendants;
  }

  private async collectDescendants(
    tenantId: string,
    descendants: Tenant[]
  ): Promise<void> {
    const children = await this.getChildren(tenantId);

    for (const child of children) {
      descendants.push(child);
      await this.collectDescendants(child.id, descendants);
    }
  }
}
