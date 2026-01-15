# Multi-Tenant Management System

一个支持3级租户层级的多租户管理系统，适用于SaaS平台、企业级应用等场景。

## 特性

- ✅ **3级租户层级**: Platform（平台） → Organization（组织） → Department（部门）
- ✅ **数据隔离**: 基于租户的完全数据隔离
- ✅ **权限管理**: 基于角色的访问控制（RBAC）
- ✅ **租户树管理**: 支持查询租户树、祖先、后代节点
- ✅ **用户管理**: 用户归属租户，支持跨租户角色分配
- ✅ **JWT认证**: 安全的Token认证机制
- ✅ **RESTful API**: 完整的REST API接口
- ✅ **TypeScript**: 类型安全的代码实现
- ✅ **PostgreSQL**: 使用PostgreSQL数据库
- ✅ **Docker支持**: 提供Docker部署方案

## 架构设计

### 租户层级结构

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

### 技术栈

- **运行时**: Node.js 18+
- **语言**: TypeScript 5+
- **Web框架**: Express.js
- **ORM**: TypeORM
- **数据库**: PostgreSQL
- **认证**: JWT
- **容器化**: Docker & Docker Compose

## 快速开始

### 前置要求

- Node.js 18 或更高版本
- PostgreSQL 15 或更高版本
- npm 或 yarn

### 安装

1. 克隆仓库
```bash
git clone <repository-url>
cd multi-tenant-system
```

2. 安装依赖
```bash
npm install
```

3. 配置环境变量
```bash
cp .env.example .env
# 编辑 .env 文件，配置数据库连接等信息
```

4. 启动PostgreSQL数据库
```bash
# 使用Docker启动
docker-compose up -d postgres

# 或使用本地PostgreSQL，确保配置正确
```

5. 启动应用
```bash
# 开发模式
npm run dev

# 生产模式
npm run build
npm start
```

应用将在 `http://localhost:3000` 启动

### 使用Docker部署

```bash
# 启动所有服务（数据库 + 应用）
docker-compose up -d

# 查看日志
docker-compose logs -f app

# 停止服务
docker-compose down
```

## 项目结构

```
multi-tenant-system/
├── src/
│   ├── config/          # 配置文件
│   │   ├── database.ts  # 数据库配置
│   │   └── env.ts       # 环境变量配置
│   ├── entities/        # 数据模型
│   │   ├── Tenant.ts    # 租户模型
│   │   ├── User.ts      # 用户模型
│   │   ├── Role.ts      # 角色模型
│   │   └── UserTenantRole.ts  # 用户租户角色关联
│   ├── services/        # 业务逻辑层
│   │   ├── TenantService.ts   # 租户服务
│   │   ├── UserService.ts     # 用户服务
│   │   ├── RoleService.ts     # 角色服务
│   │   └── AuthService.ts     # 认证服务
│   ├── routes/          # API路由
│   │   ├── tenant.routes.ts   # 租户路由
│   │   ├── user.routes.ts     # 用户路由
│   │   ├── role.routes.ts     # 角色路由
│   │   └── auth.routes.ts     # 认证路由
│   ├── middleware/      # 中间件
│   │   ├── auth.middleware.ts        # 认证中间件
│   │   ├── tenant.middleware.ts      # 租户上下文中间件
│   │   ├── error.middleware.ts       # 错误处理中间件
│   │   └── validation.middleware.ts  # 验证中间件
│   ├── utils/           # 工具类
│   │   └── AppError.ts  # 自定义错误类
│   ├── app.ts           # Express应用配置
│   └── index.ts         # 应用入口
├── .env.example         # 环境变量示例
├── docker-compose.yml   # Docker Compose配置
├── Dockerfile           # Docker镜像配置
├── package.json         # 项目依赖
├── tsconfig.json        # TypeScript配置
├── DESIGN.md            # 设计文档
├── API.md               # API文档
├── EXAMPLES.md          # 使用示例
└── README.md            # 项目说明
```

## API文档

详细的API文档请查看 [API.md](./API.md)

### 主要API端点

- **认证**
  - `POST /api/auth/login` - 用户登录
  - `POST /api/auth/refresh` - 刷新令牌
  - `GET /api/auth/me` - 获取当前用户信息
  - `POST /api/auth/logout` - 用户登出

- **租户管理**
  - `POST /api/tenants` - 创建租户
  - `GET /api/tenants/:id` - 获取租户详情
  - `PUT /api/tenants/:id` - 更新租户
  - `DELETE /api/tenants/:id` - 删除租户
  - `GET /api/tenants` - 查询租户列表
  - `GET /api/tenants/:id/children` - 获取子租户
  - `GET /api/tenants/:id/tree` - 获取租户树

- **用户管理**
  - `POST /api/users` - 创建用户
  - `GET /api/users/:id` - 获取用户详情
  - `PUT /api/users/:id` - 更新用户
  - `DELETE /api/users/:id` - 删除用户
  - `GET /api/users` - 查询用户列表
  - `POST /api/users/:id/roles` - 分配角色
  - `GET /api/users/:id/roles` - 获取用户角色

- **角色管理**
  - `POST /api/roles` - 创建角色
  - `GET /api/roles/:id` - 获取角色详情
  - `PUT /api/roles/:id` - 更新角色
  - `DELETE /api/roles/:id` - 删除角色
  - `GET /api/roles` - 查询角色列表

## 使用示例

详细的使用示例请查看 [EXAMPLES.md](./EXAMPLES.md)

### 基本使用流程

1. **登录获取Token**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

2. **创建组织（Level 2）**
```bash
curl -X POST http://localhost:3000/api/tenants \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Acme Corp",
    "code": "acme",
    "level": 2,
    "parentId": "<platform-id>"
  }'
```

3. **创建部门（Level 3）**
```bash
curl -X POST http://localhost:3000/api/tenants \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Engineering",
    "code": "acme-eng",
    "level": 3,
    "parentId": "<org-id>"
  }'
```

## 核心功能

### 1. 租户管理
- 创建、更新、删除租户
- 支持3级层级关系管理
- 租户状态管理（激活、暂停、禁用）
- 租户配置和资源配额管理

### 2. 数据隔离
- 基于租户ID的自动数据隔离
- 查询自动过滤租户数据
- 写入自动注入租户上下文

### 3. 权限控制
- 基于租户层级的权限继承
- 上级租户可以访问下级租户资源
- 同级租户数据完全隔离
- 跨租户访问需要显式授权

### 4. 用户管理
- 用户归属租户
- 支持用户跨租户访问
- 用户角色和权限管理

### 5. 角色管理
- 基于角色的访问控制（RBAC）
- 租户级角色定义
- 灵活的权限配置

## 开发

### 运行测试
```bash
npm test
```

### 构建项目
```bash
npm run build
```

### 代码检查
```bash
npm run lint
```

## 数据模型

### Tenant（租户）
- id: UUID
- name: 租户名称
- code: 唯一标识码
- level: 层级（1/2/3）
- parentId: 父租户ID
- status: 状态
- settings: 配置信息
- quota: 资源配额

### User（用户）
- id: UUID
- username: 用户名
- email: 邮箱
- password: 密码（加密）
- tenantId: 主租户ID
- status: 状态

### Role（角色）
- id: UUID
- name: 角色名称
- code: 角色代码
- tenantId: 所属租户
- permissions: 权限配置

### UserTenantRole（用户租户角色）
- id: UUID
- userId: 用户ID
- tenantId: 租户ID
- roleId: 角色ID

## 安全考虑

- 密码使用bcrypt加密存储
- JWT Token认证
- 租户数据自动隔离
- 请求参数验证
- SQL注入防护（使用ORM）
- CORS配置
- Helmet安全头

## 性能优化

- 数据库索引优化
- 租户上下文缓存
- 查询结果分页
- 连接池配置

## 扩展性

系统设计支持以下扩展：
- 增加更多租户层级
- 租户独立数据库部署
- Redis缓存集成
- 消息队列集成
- 微服务架构迁移

## 许可证

MIT

## 贡献

欢迎提交Issue和Pull Request！

## 支持

如有问题，请提交Issue或联系维护者。