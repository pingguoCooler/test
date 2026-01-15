import { Router } from 'express';
import { body, query, param } from 'express-validator';
import { TenantService } from '../services/TenantService';
import { TenantLevel, TenantStatus } from '../entities/Tenant';
import { authenticate } from '../middleware/auth.middleware';
import { tenantContext } from '../middleware/tenant.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();
const tenantService = new TenantService();

router.post(
  '/',
  authenticate,
  tenantContext,
  validate([
    body('name').isString().trim().notEmpty().withMessage('Name is required'),
    body('code')
      .isString()
      .trim()
      .notEmpty()
      .matches(/^[a-z0-9-]+$/)
      .withMessage('Code must be lowercase alphanumeric with hyphens'),
    body('level')
      .isInt({ min: 1, max: 3 })
      .withMessage('Level must be 1, 2, or 3'),
    body('parentId').optional().isUUID().withMessage('Invalid parent ID'),
    body('description').optional().isString(),
    body('settings').optional().isObject(),
    body('quota').optional().isObject(),
  ]),
  async (req, res, next) => {
    try {
      const tenant = await tenantService.createTenant(req.body);
      res.status(201).json({
        status: 'success',
        data: tenant,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id',
  authenticate,
  tenantContext,
  validate([param('id').isUUID().withMessage('Invalid tenant ID')]),
  async (req, res, next) => {
    try {
      const tenant = await tenantService.getTenantById(req.params.id);
      res.json({
        status: 'success',
        data: tenant,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  '/:id',
  authenticate,
  tenantContext,
  validate([
    param('id').isUUID().withMessage('Invalid tenant ID'),
    body('name').optional().isString().trim().notEmpty(),
    body('description').optional().isString(),
    body('status')
      .optional()
      .isIn(Object.values(TenantStatus))
      .withMessage('Invalid status'),
    body('settings').optional().isObject(),
    body('quota').optional().isObject(),
  ]),
  async (req, res, next) => {
    try {
      const tenant = await tenantService.updateTenant(req.params.id, req.body);
      res.json({
        status: 'success',
        data: tenant,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  tenantContext,
  validate([param('id').isUUID().withMessage('Invalid tenant ID')]),
  async (req, res, next) => {
    try {
      await tenantService.deleteTenant(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/',
  authenticate,
  tenantContext,
  validate([
    query('level').optional().isInt({ min: 1, max: 3 }),
    query('parentId').optional().isUUID(),
    query('status').optional().isIn(Object.values(TenantStatus)),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 }),
  ]),
  async (req, res, next) => {
    try {
      const result = await tenantService.listTenants({
        level: req.query.level ? parseInt(req.query.level as string) : undefined,
        parentId: req.query.parentId as string,
        status: req.query.status as TenantStatus,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
      });

      res.json({
        status: 'success',
        data: result.tenants,
        total: result.total,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id/children',
  authenticate,
  tenantContext,
  validate([param('id').isUUID().withMessage('Invalid tenant ID')]),
  async (req, res, next) => {
    try {
      const children = await tenantService.getChildren(req.params.id);
      res.json({
        status: 'success',
        data: children,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id/tree',
  authenticate,
  tenantContext,
  validate([param('id').isUUID().withMessage('Invalid tenant ID')]),
  async (req, res, next) => {
    try {
      const tree = await tenantService.getTenantTree(req.params.id);
      res.json({
        status: 'success',
        data: tree,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id/ancestors',
  authenticate,
  tenantContext,
  validate([param('id').isUUID().withMessage('Invalid tenant ID')]),
  async (req, res, next) => {
    try {
      const ancestors = await tenantService.getAncestors(req.params.id);
      res.json({
        status: 'success',
        data: ancestors,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id/descendants',
  authenticate,
  tenantContext,
  validate([param('id').isUUID().withMessage('Invalid tenant ID')]),
  async (req, res, next) => {
    try {
      const descendants = await tenantService.getDescendants(req.params.id);
      res.json({
        status: 'success',
        data: descendants,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
