/**
 * Authentication Middleware
 * Verify JWT token dan attach user ke request
 */

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { JwtHelper } from '../utils/jwt';
import { ApiError } from '../utils/ApiError';
import prisma from '../config/database';

/**
 * Middleware untuk verify JWT token
 */
export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Extract token dari header
    const token = JwtHelper.extractTokenFromHeader(req.headers.authorization);

    // Verify token
    const decoded = JwtHelper.verifyAccessToken(token);

    // Check if user exists dan masih aktif
    const user = await prisma.users.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        full_name: true,
        is_active: true
      }
    });

    if (!user) {
      throw ApiError.unauthorized('User not found');
    }

    if (!user.is_active) {
      throw ApiError.forbidden('User account is inactive');
    }

    // Attach user ke request
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      full_name: user.full_name
    };

    next();
  } catch (error) {
    next(error);
  }
};
