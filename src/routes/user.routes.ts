import { Router } from 'express';
import { body, query, param } from 'express-validator';
import { UserService } from '../services/UserService';
import { UserStatus } from '../entities/User';
import { authenticate } from '../middleware/auth.middleware';
import { tenantContext } from '../middleware/tenant.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();
const userService = new UserService();

router.post(
  '/',
  authenticate,
  tenantContext,
  validate([
    body('username')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 3, max: 50 })
      .withMessage('Username must be 3-50 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
    body('password')
      .isString()
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('fullName').optional().isString().trim(),
    body('tenantId').isUUID().withMessage('Invalid tenant ID'),
    body('status').optional().isIn(Object.values(UserStatus)),
    body('metadata').optional().isObject(),
  ]),
  async (req, res, next) => {
    try {
      const user = await userService.createUser(req.body);
      res.status(201).json({
        status: 'success',
        data: user,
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
  validate([param('id').isUUID().withMessage('Invalid user ID')]),
  async (req, res, next) => {
    try {
      const user = await userService.getUserById(req.params.id);
      res.json({
        status: 'success',
        data: user,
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
    param('id').isUUID().withMessage('Invalid user ID'),
    body('fullName').optional().isString().trim(),
    body('email').optional().isEmail().normalizeEmail(),
    body('status').optional().isIn(Object.values(UserStatus)),
    body('metadata').optional().isObject(),
  ]),
  async (req, res, next) => {
    try {
      const user = await userService.updateUser(req.params.id, req.body);
      res.json({
        status: 'success',
        data: user,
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
  validate([param('id').isUUID().withMessage('Invalid user ID')]),
  async (req, res, next) => {
    try {
      await userService.deleteUser(req.params.id);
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
    query('status').optional().isIn(Object.values(UserStatus)),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 }),
  ]),
  async (req, res, next) => {
    try {
      const result = await userService.listUsers({
        tenantId: req.query.tenantId as string,
        status: req.query.status as UserStatus,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
      });

      res.json({
        status: 'success',
        data: result.users,
        total: result.total,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/:id/roles',
  authenticate,
  tenantContext,
  validate([
    param('id').isUUID().withMessage('Invalid user ID'),
    body('tenantId').isUUID().withMessage('Invalid tenant ID'),
    body('roleId').isUUID().withMessage('Invalid role ID'),
  ]),
  async (req, res, next) => {
    try {
      const assignment = await userService.assignRole({
        userId: req.params.id,
        tenantId: req.body.tenantId,
        roleId: req.body.roleId,
      });

      res.status(201).json({
        status: 'success',
        data: assignment,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  '/:id/roles/:roleId',
  authenticate,
  tenantContext,
  validate([
    param('id').isUUID().withMessage('Invalid user ID'),
    param('roleId').isUUID().withMessage('Invalid role ID'),
    query('tenantId').isUUID().withMessage('Invalid tenant ID'),
  ]),
  async (req, res, next) => {
    try {
      await userService.removeRole(
        req.params.id,
        req.query.tenantId as string,
        req.params.roleId
      );

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id/roles',
  authenticate,
  tenantContext,
  validate([
    param('id').isUUID().withMessage('Invalid user ID'),
    query('tenantId').optional().isUUID(),
  ]),
  async (req, res, next) => {
    try {
      const roles = await userService.getUserRoles(
        req.params.id,
        req.query.tenantId as string
      );

      res.json({
        status: 'success',
        data: roles,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
