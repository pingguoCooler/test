# API Documentation

## Base URL
```
http://localhost:3000/api
```

## Authentication

All endpoints except `/auth/login` require authentication via JWT token in the Authorization header:

```
Authorization: Bearer <access_token>
```

## Response Format

### Success Response
```json
{
  "status": "success",
  "data": { ... }
}
```

### Error Response
```json
{
  "status": "error",
  "message": "Error description"
}
```

## API Endpoints

### Authentication

#### POST /auth/login
Login with username and password.

**Request Body:**
```json
{
  "username": "admin",
  "password": "password123"
}
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "user": {
      "id": "uuid",
      "username": "admin",
      "email": "admin@example.com",
      "tenantId": "uuid",
      "status": "active"
    },
    "tokens": {
      "accessToken": "jwt-token",
      "refreshToken": "jwt-refresh-token"
    }
  }
}
```

#### POST /auth/refresh
Refresh access token.

**Request Body:**
```json
{
  "refreshToken": "jwt-refresh-token"
}
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "tokens": {
      "accessToken": "new-jwt-token",
      "refreshToken": "new-jwt-refresh-token"
    }
  }
}
```

#### GET /auth/me
Get current user information.

**Response:**
```json
{
  "status": "success",
  "data": {
    "id": "uuid",
    "username": "admin",
    "email": "admin@example.com",
    "tenantId": "uuid"
  }
}
```

#### POST /auth/logout
Logout current user.

**Response:**
```json
{
  "status": "success",
  "message": "Logged out successfully"
}
```

### Tenants

#### POST /tenants
Create a new tenant.

**Request Body:**
```json
{
  "name": "Organization ABC",
  "code": "org-abc",
  "level": 2,
  "parentId": "parent-tenant-uuid",
  "description": "Description",
  "settings": {
    "theme": "dark"
  },
  "quota": {
    "maxUsers": 100,
    "maxStorage": 1000000000
  }
}
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "id": "uuid",
    "name": "Organization ABC",
    "code": "org-abc",
    "level": 2,
    "parentId": "parent-tenant-uuid",
    "status": "active",
    "createdAt": "2024-01-15T10:00:00Z"
  }
}
```

#### GET /tenants/:id
Get tenant by ID.

**Response:**
```json
{
  "status": "success",
  "data": {
    "id": "uuid",
    "name": "Organization ABC",
    "code": "org-abc",
    "level": 2,
    "parent": {
      "id": "parent-uuid",
      "name": "Platform"
    }
  }
}
```

#### PUT /tenants/:id
Update tenant.

**Request Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "status": "suspended",
  "settings": { ... },
  "quota": { ... }
}
```

#### DELETE /tenants/:id
Delete tenant (only if it has no children).

**Response:** 204 No Content

#### GET /tenants
List tenants with filters.

**Query Parameters:**
- `level` (optional): Filter by tenant level (1, 2, 3)
- `parentId` (optional): Filter by parent tenant ID
- `status` (optional): Filter by status (active, suspended, inactive)
- `limit` (optional): Limit results (default: all)
- `offset` (optional): Offset for pagination

**Response:**
```json
{
  "status": "success",
  "data": [ ... ],
  "total": 50
}
```

#### GET /tenants/:id/children
Get direct children of a tenant.

**Response:**
```json
{
  "status": "success",
  "data": [ ... ]
}
```

#### GET /tenants/:id/tree
Get full tenant tree starting from a tenant.

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": "uuid",
      "name": "Platform",
      "children": [
        {
          "id": "uuid",
          "name": "Organization",
          "children": [ ... ]
        }
      ]
    }
  ]
}
```

#### GET /tenants/:id/ancestors
Get all ancestor tenants.

**Response:**
```json
{
  "status": "success",
  "data": [ ... ]
}
```

#### GET /tenants/:id/descendants
Get all descendant tenants.

**Response:**
```json
{
  "status": "success",
  "data": [ ... ]
}
```

### Users

#### POST /users
Create a new user.

**Request Body:**
```json
{
  "username": "john.doe",
  "email": "john@example.com",
  "password": "password123",
  "fullName": "John Doe",
  "tenantId": "tenant-uuid",
  "status": "active",
  "metadata": {
    "department": "Engineering"
  }
}
```

#### GET /users/:id
Get user by ID.

#### PUT /users/:id
Update user.

**Request Body:**
```json
{
  "fullName": "Updated Name",
  "email": "newemail@example.com",
  "status": "inactive",
  "metadata": { ... }
}
```

#### DELETE /users/:id
Delete user.

#### GET /users
List users with filters.

**Query Parameters:**
- `tenantId` (optional): Filter by tenant
- `status` (optional): Filter by status
- `limit` (optional): Limit results
- `offset` (optional): Offset for pagination

#### POST /users/:id/roles
Assign role to user for a tenant.

**Request Body:**
```json
{
  "tenantId": "tenant-uuid",
  "roleId": "role-uuid"
}
```

#### DELETE /users/:id/roles/:roleId
Remove role from user.

**Query Parameters:**
- `tenantId` (required): Tenant ID

#### GET /users/:id/roles
Get user roles.

**Query Parameters:**
- `tenantId` (optional): Filter by tenant

### Roles

#### POST /roles
Create a new role.

**Request Body:**
```json
{
  "name": "Administrator",
  "code": "admin",
  "tenantId": "tenant-uuid",
  "permissions": {
    "users": ["read", "write", "delete"],
    "tenants": ["read", "write"]
  },
  "description": "Administrator role"
}
```

#### GET /roles/:id
Get role by ID.

#### PUT /roles/:id
Update role.

**Request Body:**
```json
{
  "name": "Updated Role Name",
  "permissions": { ... },
  "description": "Updated description"
}
```

#### DELETE /roles/:id
Delete role.

#### GET /roles
List roles with filters.

**Query Parameters:**
- `tenantId` (optional): Filter by tenant
- `limit` (optional): Limit results
- `offset` (optional): Offset for pagination

## Error Codes

- `400` - Bad Request (validation error)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error
