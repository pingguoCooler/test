import { DataSource } from 'typeorm';
import { config } from './env';
import { Tenant } from '../entities/Tenant';
import { User } from '../entities/User';
import { Role } from '../entities/Role';
import { UserTenantRole } from '../entities/UserTenantRole';

export const AppDataSource = new DataSource({
  type: config.db.type as any,
  host: config.db.host,
  port: config.db.port,
  username: config.db.username,
  password: config.db.password,
  database: config.db.database,
  synchronize: config.nodeEnv === 'development', // Auto-sync in dev only
  logging: config.nodeEnv === 'development',
  entities: [Tenant, User, Role, UserTenantRole],
  migrations: ['src/migrations/**/*.ts'],
  subscribers: [],
});
