import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { User } from '../entities/User';
import { UserService } from './UserService';
import { AppError } from '../utils/AppError';

export interface LoginDto {
  username: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  userId: string;
  username: string;
  tenantId: string;
}

export class AuthService {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  async login(dto: LoginDto): Promise<{ user: User; tokens: AuthTokens }> {
    // Find user by username
    const user = await this.userService.getUserByUsername(dto.username);

    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }

    // Verify password
    const isPasswordValid = await this.userService.verifyPassword(
      user,
      dto.password
    );

    if (!isPasswordValid) {
      throw new AppError('Invalid credentials', 401);
    }

    // Check if user is active
    if (user.status !== 'active') {
      throw new AppError('User account is not active', 403);
    }

    // Generate tokens
    const tokens = this.generateTokens(user);

    return { user, tokens };
  }

  generateTokens(user: User): AuthTokens {
    const payload: JwtPayload = {
      userId: user.id,
      username: user.username,
      tenantId: user.tenantId,
    };

    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });

    const refreshToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.refreshExpiresIn,
    });

    return { accessToken, refreshToken };
  }

  verifyToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, config.jwt.secret) as JwtPayload;
    } catch (error) {
      throw new AppError('Invalid token', 401);
    }
  }

  async refreshTokens(refreshToken: string): Promise<AuthTokens> {
    const payload = this.verifyToken(refreshToken);
    const user = await this.userService.getUserById(payload.userId);

    if (user.status !== 'active') {
      throw new AppError('User account is not active', 403);
    }

    return this.generateTokens(user);
  }
}
