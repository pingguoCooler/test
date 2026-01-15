import { Router } from 'express';
import { body } from 'express-validator';
import { AuthService } from '../services/AuthService';
import { UserService } from '../services/UserService';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();
const authService = new AuthService();
const userService = new UserService();

router.post(
  '/login',
  validate([
    body('username').isString().trim().notEmpty().withMessage('Username is required'),
    body('password').isString().notEmpty().withMessage('Password is required'),
  ]),
  async (req, res, next) => {
    try {
      const { user, tokens } = await authService.login(req.body);

      res.json({
        status: 'success',
        data: {
          user,
          tokens,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/refresh',
  validate([
    body('refreshToken').isString().notEmpty().withMessage('Refresh token is required'),
  ]),
  async (req, res, next) => {
    try {
      const tokens = await authService.refreshTokens(req.body.refreshToken);

      res.json({
        status: 'success',
        data: { tokens },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        status: 'error',
        message: 'Not authenticated',
      });
    }

    const user = await userService.getUserById(req.user.userId);

    res.json({
      status: 'success',
      data: user,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', authenticate, async (req: AuthRequest, res, next) => {
  try {
    // In a real application, you might want to invalidate the token
    // by adding it to a blacklist stored in Redis or database
    res.json({
      status: 'success',
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
