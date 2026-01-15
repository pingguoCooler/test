import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

export enum TenantLevel {
  PLATFORM = 1,
  ORGANIZATION = 2,
  DEPARTMENT = 3,
}

export enum TenantStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  INACTIVE = 'inactive',
}

@Entity('tenants')
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  code!: string;

  @Column({ type: 'int' })
  level!: TenantLevel;

  @Column({ type: 'uuid', nullable: true })
  parentId!: string | null;

  @ManyToOne(() => Tenant, (tenant) => tenant.children, { nullable: true })
  @JoinColumn({ name: 'parentId' })
  parent!: Tenant | null;

  @OneToMany(() => Tenant, (tenant) => tenant.parent)
  children!: Tenant[];

  @Column({
    type: 'enum',
    enum: TenantStatus,
    default: TenantStatus.ACTIVE,
  })
  status!: TenantStatus;

  @Column({ type: 'jsonb', nullable: true })
  settings!: Record<string, any> | null;

  @Column({ type: 'jsonb', nullable: true })
  quota!: Record<string, any> | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Helper method to check if tenant can have children
  canHaveChildren(): boolean {
    return this.level < TenantLevel.DEPARTMENT;
  }

  // Helper method to get allowed child level
  getAllowedChildLevel(): TenantLevel | null {
    if (this.level === TenantLevel.PLATFORM) {
      return TenantLevel.ORGANIZATION;
    } else if (this.level === TenantLevel.ORGANIZATION) {
      return TenantLevel.DEPARTMENT;
    }
    return null;
  }
}
