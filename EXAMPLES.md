# Usage Examples

## Complete Workflow Example

This guide demonstrates a complete workflow for setting up a multi-tenant system.

### 1. Setup and Start the System

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start PostgreSQL with Docker
docker-compose up -d postgres

# Start the application
npm run dev
```

### 2. Create Initial Platform Tenant

The platform tenant is created automatically on first startup with code `platform`.

### 3. Create an Organization (Level 2)

First, you need to login to get an access token. For this example, you'll need to create an initial admin user first.

```bash
# Create initial admin user (you'll need to do this via database or a seed script)
# For this example, assume we have a platform admin user
```

Login:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }'
```

Response:
```json
{
  "status": "success",
  "data": {
    "user": { ... },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1...",
      "refreshToken": "eyJhbGciOiJIUzI1..."
    }
  }
}
```

Create an organization:
```bash
curl -X POST http://localhost:3000/api/tenants \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Acme Corporation",
    "code": "acme-corp",
    "level": 2,
    "parentId": "<platform-tenant-id>",
    "description": "Acme Corporation main tenant",
    "quota": {
      "maxUsers": 500,
      "maxStorage": 10737418240
    }
  }'
```

### 4. Create Departments (Level 3)

```bash
# Create Engineering Department
curl -X POST http://localhost:3000/api/tenants \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Engineering Department",
    "code": "acme-engineering",
    "level": 3,
    "parentId": "<acme-corp-tenant-id>",
    "description": "Engineering team",
    "quota": {
      "maxUsers": 100
    }
  }'

# Create Sales Department
curl -X POST http://localhost:3000/api/tenants \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sales Department",
    "code": "acme-sales",
    "level": 3,
    "parentId": "<acme-corp-tenant-id>",
    "description": "Sales team",
    "quota": {
      "maxUsers": 50
    }
  }'
```

### 5. Create Roles

```bash
# Create Admin role for Engineering department
curl -X POST http://localhost:3000/api/roles \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Engineering Admin",
    "code": "eng-admin",
    "tenantId": "<engineering-dept-id>",
    "permissions": {
      "projects": ["read", "write", "delete"],
      "users": ["read", "write"],
      "resources": ["read", "write", "delete"]
    },
    "description": "Administrator for engineering department"
  }'

# Create Developer role
curl -X POST http://localhost:3000/api/roles \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Developer",
    "code": "developer",
    "tenantId": "<engineering-dept-id>",
    "permissions": {
      "projects": ["read", "write"],
      "resources": ["read", "write"]
    },
    "description": "Standard developer role"
  }'
```

### 6. Create Users

```bash
# Create user in Engineering department
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john.doe",
    "email": "john.doe@acme.com",
    "password": "SecureP@ssw0rd",
    "fullName": "John Doe",
    "tenantId": "<engineering-dept-id>",
    "metadata": {
      "position": "Senior Developer",
      "hireDate": "2024-01-01"
    }
  }'

# Create user in Sales department
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "jane.smith",
    "email": "jane.smith@acme.com",
    "password": "SecureP@ssw0rd",
    "fullName": "Jane Smith",
    "tenantId": "<sales-dept-id>",
    "metadata": {
      "position": "Sales Manager",
      "hireDate": "2024-01-01"
    }
  }'
```

### 7. Assign Roles to Users

```bash
# Assign Developer role to John Doe
curl -X POST http://localhost:3000/api/users/<john-user-id>/roles \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId": "<engineering-dept-id>",
    "roleId": "<developer-role-id>"
  }'
```

### 8. Query Tenant Hierarchy

```bash
# Get tenant tree
curl -X GET "http://localhost:3000/api/tenants/<platform-id>/tree" \
  -H "Authorization: Bearer <access_token>"

# Get children of organization
curl -X GET "http://localhost:3000/api/tenants/<acme-corp-id>/children" \
  -H "Authorization: Bearer <access_token>"

# Get ancestors of a department
curl -X GET "http://localhost:3000/api/tenants/<engineering-dept-id>/ancestors" \
  -H "Authorization: Bearer <access_token>"
```

### 9. List Resources with Filters

```bash
# List all tenants at organization level
curl -X GET "http://localhost:3000/api/tenants?level=2" \
  -H "Authorization: Bearer <access_token>"

# List users in Engineering department
curl -X GET "http://localhost:3000/api/users?tenantId=<engineering-dept-id>" \
  -H "Authorization: Bearer <access_token>"

# List roles for a tenant
curl -X GET "http://localhost:3000/api/roles?tenantId=<engineering-dept-id>" \
  -H "Authorization: Bearer <access_token>"
```

### 10. Update Resources

```bash
# Update tenant status
curl -X PUT http://localhost:3000/api/tenants/<tenant-id> \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "suspended"
  }'

# Update user information
curl -X PUT http://localhost:3000/api/users/<user-id> \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "John David Doe",
    "metadata": {
      "position": "Lead Developer"
    }
  }'
```

## Node.js/TypeScript Client Example

```typescript
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api';

class MultiTenantClient {
  private accessToken: string = '';

  async login(username: string, password: string) {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      username,
      password,
    });

    this.accessToken = response.data.data.tokens.accessToken;
    return response.data.data;
  }

  private getHeaders() {
    return {
      Authorization: `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  async createTenant(data: any) {
    const response = await axios.post(`${API_BASE_URL}/tenants`, data, {
      headers: this.getHeaders(),
    });
    return response.data.data;
  }

  async getTenant(id: string) {
    const response = await axios.get(`${API_BASE_URL}/tenants/${id}`, {
      headers: this.getHeaders(),
    });
    return response.data.data;
  }

  async listTenants(filters?: any) {
    const response = await axios.get(`${API_BASE_URL}/tenants`, {
      headers: this.getHeaders(),
      params: filters,
    });
    return response.data;
  }

  async createUser(data: any) {
    const response = await axios.post(`${API_BASE_URL}/users`, data, {
      headers: this.getHeaders(),
    });
    return response.data.data;
  }

  async assignRole(userId: string, tenantId: string, roleId: string) {
    const response = await axios.post(
      `${API_BASE_URL}/users/${userId}/roles`,
      { tenantId, roleId },
      { headers: this.getHeaders() }
    );
    return response.data.data;
  }
}

// Usage
async function main() {
  const client = new MultiTenantClient();

  // Login
  await client.login('admin', 'admin123');

  // Create organization
  const org = await client.createTenant({
    name: 'My Organization',
    code: 'my-org',
    level: 2,
    parentId: 'platform-id',
  });

  // Create department
  const dept = await client.createTenant({
    name: 'Engineering',
    code: 'my-org-eng',
    level: 3,
    parentId: org.id,
  });

  // Create user
  const user = await client.createUser({
    username: 'developer',
    email: 'dev@example.com',
    password: 'password123',
    tenantId: dept.id,
  });

  console.log('Setup complete!', { org, dept, user });
}
```

## Common Scenarios

### Scenario 1: Multi-Company SaaS Platform

```
Platform (Level 1)
├── Company A (Level 2)
│   ├── IT Department (Level 3)
│   ├── HR Department (Level 3)
│   └── Sales Department (Level 3)
├── Company B (Level 2)
│   ├── Engineering (Level 3)
│   └── Marketing (Level 3)
└── Company C (Level 2)
    └── Operations (Level 3)
```

### Scenario 2: Enterprise Application

```
Platform (Level 1)
└── Enterprise Corp (Level 2)
    ├── North America Region (Level 3)
    ├── Europe Region (Level 3)
    └── Asia Pacific Region (Level 3)
```

### Scenario 3: Educational Platform

```
Platform (Level 1)
├── University A (Level 2)
│   ├── Computer Science Dept (Level 3)
│   ├── Mathematics Dept (Level 3)
│   └── Physics Dept (Level 3)
└── University B (Level 2)
    ├── Engineering Dept (Level 3)
    └── Business Dept (Level 3)
```
