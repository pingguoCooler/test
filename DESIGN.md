# 多租户管理系统设计文档

## 概述
本系统实现了一个支持3级租户层级的多租户管理系统，适用于SaaS平台、企业级应用等场景。

## 租户层级结构

```
Level 1: Platform (平台级)
    ├── Level 2: Organization (组织级)
    │   ├── Level 3: Department (部门级)
    │   ├── Level 3: Department (部门级)
    │   └── ...
    ├── Level 2: Organization (组织级)
    │   └── ...
    └── ...
```

### Level 1 - 平台级租户 (Platform)
- 系统的顶级租户
- 代表整个SaaS平台或应用实例
- 拥有全局配置和资源
- 可以管理所有下级租户

### Level 2 - 组织级租户 (Organization)
- 中间层租户，通常代表企业、公司或大型团队
- 继承平台级配置
- 可以有自己的资源配额和权限
- 可以管理下属部门

### Level 3 - 部门级租户 (Department)
- 最底层租户，代表部门、团队或项目组
- 继承组织级配置
- 拥有独立的资源和数据隔离
- 终端用户通常属于这一层级

## 核心功能

### 1. 租户管理
- 创建、更新、删除租户
- 支持租户层级关系管理
- 租户状态管理（激活、暂停、禁用）
- 租户配置管理

### 2. 数据隔离
- 基于租户ID的数据隔离
- 支持共享数据库、独立Schema、独立数据库多种模式
- 自动注入租户上下文

### 3. 权限控制
- 基于租户层级的权限继承
- 跨租户访问控制
- 角色权限管理（RBAC）

### 4. 资源配额
- 按租户分配资源配额
- 资源使用统计和限制
- 配额继承和覆盖

### 5. 用户管理
- 用户归属租户
- 支持用户跨租户访问
- 用户角色和权限管理

## 技术架构

### 技术栈
- **运行时**: Node.js 18+
- **语言**: TypeScript 5+
- **Web框架**: Express.js
- **ORM**: TypeORM
- **数据库**: PostgreSQL (支持MySQL)
- **认证**: JWT
- **文档**: Swagger/OpenAPI

### 系统架构

```
┌─────────────────────────────────────────────┐
│           API Layer (Express)               │
│  ┌──────────────────────────────────────┐  │
│  │   Tenant Context Middleware          │  │
│  │   Authentication Middleware          │  │
│  │   Authorization Middleware           │  │
│  └──────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│          Service Layer                      │
│  ┌──────────────────────────────────────┐  │
│  │   TenantService                      │  │
│  │   UserService                        │  │
│  │   QuotaService                       │  │
│  │   AuthService                        │  │
│  └──────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│          Data Layer (TypeORM)               │
│  ┌──────────────────────────────────────┐  │
│  │   Tenant Entity                      │  │
│  │   User Entity                        │  │
│  │   Role Entity                        │  │
│  │   Resource Entity                    │  │
│  └──────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│          Database (PostgreSQL)              │
└─────────────────────────────────────────────┘
```

## 数据模型

### Tenant (租户表)
```typescript
{
  id: string (UUID)
  name: string
  code: string (唯一标识)
  level: number (1, 2, 3)
  parentId: string (父租户ID)
  status: enum (active, suspended, inactive)
  settings: JSON (租户配置)
  quota: JSON (资源配额)
  createdAt: Date
  updatedAt: Date
}
```

### User (用户表)
```typescript
{
  id: string (UUID)
  username: string
  email: string
  password: string (加密)
  tenantId: string (主租户)
  status: enum (active, inactive)
  createdAt: Date
  updatedAt: Date
}
```

### UserTenantRole (用户租户角色关联表)
```typescript
{
  id: string (UUID)
  userId: string
  tenantId: string
  roleId: string
  createdAt: Date
}
```

### Role (角色表)
```typescript
{
  id: string (UUID)
  name: string
  code: string
  tenantId: string
  permissions: JSON
  createdAt: Date
  updatedAt: Date
}
```

## API设计

### 租户管理 API
- `POST /api/tenants` - 创建租户
- `GET /api/tenants/:id` - 获取租户详情
- `GET /api/tenants` - 查询租户列表
- `PUT /api/tenants/:id` - 更新租户
- `DELETE /api/tenants/:id` - 删除租户
- `GET /api/tenants/:id/children` - 获取子租户列表
- `GET /api/tenants/:id/tree` - 获取租户树

### 用户管理 API
- `POST /api/users` - 创建用户
- `GET /api/users/:id` - 获取用户详情
- `GET /api/users` - 查询用户列表
- `PUT /api/users/:id` - 更新用户
- `DELETE /api/users/:id` - 删除用户

### 认证 API
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/logout` - 用户登出
- `POST /api/auth/refresh` - 刷新令牌
- `GET /api/auth/me` - 获取当前用户信息

## 安全设计

### 数据隔离策略
1. **查询自动过滤**: 所有数据查询自动添加租户ID过滤
2. **写入自动注入**: 所有数据写入自动注入租户ID
3. **跨租户访问控制**: 需要显式权限才能访问其他租户数据

### 权限模型
1. **层级继承**: 上级租户可以访问下级租户资源
2. **横向隔离**: 同级租户数据完全隔离
3. **显式授权**: 跨租户访问需要明确授权

## 部署方案

### 开发环境
```bash
npm install
npm run dev
```

### 生产环境
```bash
npm run build
npm start
```

### Docker部署
```bash
docker-compose up -d
```

## 扩展性考虑

1. **动态租户层级**: 可扩展支持更多层级
2. **插件系统**: 支持租户级插件和配置
3. **多数据库支持**: 支持租户独立数据库实例
4. **缓存优化**: Redis缓存租户配置和权限
5. **监控和审计**: 租户级操作日志和审计
