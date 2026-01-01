/**
 * Authorization Middleware
 * Role-based access control
 */

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { Role } from '@prisma/client';

/**
 * Middleware untuk check user role
 * @param allowedRoles - Array of roles yang diizinkan
 */
export const authorize = (...allowedRoles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // Check if user exists (harus sudah authenticate dulu)
      if (!req.user) {
        throw ApiError.unauthorized('Authentication required');
      }

      // Check if user role is allowed
      if (!allowedRoles.includes(req.user.role)) {
        throw ApiError.forbidden(
          `Access denied. Required roles: ${allowedRoles.join(', ')}`
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
