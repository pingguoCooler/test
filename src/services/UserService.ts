import { Repository } from 'typeorm';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/database';
import { User, UserStatus } from '../entities/User';
import { UserTenantRole } from '../entities/UserTenantRole';
import { AppError } from '../utils/AppError';
import { TenantService } from './TenantService';

export interface CreateUserDto {
  username: string;
  email: string;
  password: string;
  fullName?: string;
  tenantId: string;
  status?: UserStatus;
  metadata?: Record<string, any>;
}

export interface UpdateUserDto {
  fullName?: string;
  email?: string;
  status?: UserStatus;
  metadata?: Record<string, any>;
}

export interface AssignRoleDto {
  userId: string;
  tenantId: string;
  roleId: string;
}

export class UserService {
  private userRepository: Repository<User>;
  private userTenantRoleRepository: Repository<UserTenantRole>;
  private tenantService: TenantService;

  constructor() {
    this.userRepository = AppDataSource.getRepository(User);
    this.userTenantRoleRepository = AppDataSource.getRepository(UserTenantRole);
    this.tenantService = new TenantService();
  }

  async createUser(dto: CreateUserDto): Promise<User> {
    // Check if username or email already exists
    const existingUser = await this.userRepository.findOne({
      where: [{ username: dto.username }, { email: dto.email }],
    });

    if (existingUser) {
      throw new AppError('Username or email already exists', 400);
    }

    // Validate tenant exists
    await this.tenantService.getTenantById(dto.tenantId);

    // Hash password
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Create user
    const user = this.userRepository.create({
      username: dto.username,
      email: dto.email,
      password: hashedPassword,
      fullName: dto.fullName || null,
      tenantId: dto.tenantId,
      status: dto.status || UserStatus.ACTIVE,
      metadata: dto.metadata || null,
    });

    return await this.userRepository.save(user);
  }

  async getUserById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['tenant'],
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    return user;
  }

  async getUserByUsername(username: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { username },
      relations: ['tenant'],
    });
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { email },
      relations: ['tenant'],
    });
  }

  async updateUser(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.getUserById(id);

    if (dto.fullName !== undefined) user.fullName = dto.fullName;
    if (dto.email !== undefined) {
      // Check if email is already taken by another user
      const existingUser = await this.userRepository.findOne({
        where: { email: dto.email },
      });
      if (existingUser && existingUser.id !== id) {
        throw new AppError('Email already exists', 400);
      }
      user.email = dto.email;
    }
    if (dto.status !== undefined) user.status = dto.status;
    if (dto.metadata !== undefined) user.metadata = dto.metadata;

    return await this.userRepository.save(user);
  }

  async updatePassword(id: string, newPassword: string): Promise<void> {
    const user = await this.getUserById(id);
    user.password = await bcrypt.hash(newPassword, 10);
    await this.userRepository.save(user);
  }

  async deleteUser(id: string): Promise<void> {
    const user = await this.getUserById(id);
    await this.userRepository.remove(user);
  }

  async listUsers(options?: {
    tenantId?: string;
    status?: UserStatus;
    limit?: number;
    offset?: number;
  }): Promise<{ users: User[]; total: number }> {
    const queryBuilder = this.userRepository.createQueryBuilder('user');

    if (options?.tenantId !== undefined) {
      queryBuilder.andWhere('user.tenantId = :tenantId', {
        tenantId: options.tenantId,
      });
    }

    if (options?.status !== undefined) {
      queryBuilder.andWhere('user.status = :status', {
        status: options.status,
      });
    }

    const total = await queryBuilder.getCount();

    queryBuilder.orderBy('user.createdAt', 'DESC');

    if (options?.limit) {
      queryBuilder.limit(options.limit);
    }

    if (options?.offset) {
      queryBuilder.offset(options.offset);
    }

    const users = await queryBuilder.getMany();

    return { users, total };
  }

  async verifyPassword(user: User, password: string): Promise<boolean> {
    return await bcrypt.compare(password, user.password);
  }

  async assignRole(dto: AssignRoleDto): Promise<UserTenantRole> {
    // Check if user exists
    await this.getUserById(dto.userId);

    // Check if tenant exists
    await this.tenantService.getTenantById(dto.tenantId);

    // Check if assignment already exists
    const existing = await this.userTenantRoleRepository.findOne({
      where: {
        userId: dto.userId,
        tenantId: dto.tenantId,
        roleId: dto.roleId,
      },
    });

    if (existing) {
      throw new AppError('Role already assigned to user for this tenant', 400);
    }

    const userTenantRole = this.userTenantRoleRepository.create({
      userId: dto.userId,
      tenantId: dto.tenantId,
      roleId: dto.roleId,
    });

    return await this.userTenantRoleRepository.save(userTenantRole);
  }

  async removeRole(userId: string, tenantId: string, roleId: string): Promise<void> {
    const userTenantRole = await this.userTenantRoleRepository.findOne({
      where: { userId, tenantId, roleId },
    });

    if (!userTenantRole) {
      throw new AppError('Role assignment not found', 404);
    }

    await this.userTenantRoleRepository.remove(userTenantRole);
  }

  async getUserRoles(userId: string, tenantId?: string): Promise<UserTenantRole[]> {
    const queryBuilder = this.userTenantRoleRepository
      .createQueryBuilder('utr')
      .where('utr.userId = :userId', { userId })
      .leftJoinAndSelect('utr.role', 'role')
      .leftJoinAndSelect('utr.tenant', 'tenant');

    if (tenantId) {
      queryBuilder.andWhere('utr.tenantId = :tenantId', { tenantId });
    }

    return await queryBuilder.getMany();
  }
}
