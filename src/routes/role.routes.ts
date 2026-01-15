import { Router } from 'express';
import { body, query, param } from 'express-validator';
import { RoleService } from '../services/RoleService';
import { authenticate } from '../middleware/auth.middleware';
import { tenantContext } from '../middleware/tenant.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();
const roleService = new RoleService();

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
      .matches(/^[a-z0-9-_]+$/)
      .withMessage('Code must be lowercase alphanumeric with hyphens/underscores'),
    body('tenantId').isUUID().withMessage('Invalid tenant ID'),
    body('permissions').optional().isObject(),
    body('description').optional().isString(),
  ]),
  async (req, res, next) => {
    try {
      const role = await roleService.createRole(req.body);
      res.status(201).json({
        status: 'success',
        data: role,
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
  validate([param('id').isUUID().withMessage('Invalid role ID')]),
  async (req, res, next) => {
    try {
      const role = await roleService.getRoleById(req.params.id);
      res.json({
        status: 'success',
        data: role,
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
    param('id').isUUID().withMessage('Invalid role ID'),
    body('name').optional().isString().trim().notEmpty(),
    body('permissions').optional().isObject(),
    body('description').optional().isString(),
  ]),
  async (req, res, next) => {
    try {
      const role = await roleService.updateRole(req.params.id, req.body);
      res.json({
        status: 'success',
        data: role,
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
  validate([param('id').isUUID().withMessage('Invalid role ID')]),
  async (req, res, next) => {
    try {
      await roleService.deleteRole(req.params.id);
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
    query('tenantId').optional().isUUID(),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 }),
  ]),
  async (req, res, next) => {
    try {
      const result = await roleService.listRoles({
        tenantId: req.query.tenantId as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
      });

      res.json({
        status: 'success',
        data: result.roles,
        total: result.total,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
