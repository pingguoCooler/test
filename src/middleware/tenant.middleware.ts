import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';
import { TenantService } from '../services/TenantService';
import { AppError } from '../utils/AppError';

const tenantService = new TenantService();

export interface TenantRequest extends AuthRequest {
  currentTenant?: {
    id: string;
    level: number;
    ancestors: string[];
  };
}

export const tenantContext = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    // Get user's tenant
    const tenant = await tenantService.getTenantById(req.user.tenantId);

    // Get all ancestor tenant IDs for permission checking
    const ancestors = await tenantService.getAncestors(tenant.id);
    const ancestorIds = ancestors.map((a) => a.id);

    req.currentTenant = {
      id: tenant.id,
      level: tenant.level,
      ancestors: ancestorIds,
    };

    next();
  } catch (error) {
    next(error);
  }
};

export const requireTenantAccess = (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const targetTenantId = req.params.tenantId || req.body.tenantId;

    if (!targetTenantId) {
      return next();
    }

    if (!req.currentTenant) {
      throw new AppError('Tenant context required', 401);
    }

    // User can access their own tenant
    if (targetTenantId === req.currentTenant.id) {
      return next();
    }

    // User can access ancestor tenants
    if (req.currentTenant.ancestors.includes(targetTenantId)) {
      return next();
    }

    throw new AppError('Access denied to this tenant', 403);
  } catch (error) {
    next(error);
  }
};
