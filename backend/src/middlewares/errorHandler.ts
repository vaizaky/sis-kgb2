/**
 * Error Handler Middleware
 * Central error handling untuk semua errors
 */

import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { config } from '../config/env';
import { Prisma } from '@prisma/client';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Default error
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: any = undefined;

  // ApiError (custom errors)
  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
  }
  // Prisma errors
  else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    statusCode = 400;
    
    // Unique constraint violation
    if (err.code === 'P2002') {
      const target = (err.meta?.target as string[]) || [];
      message = `${target.join(', ')} already exists`;
    }
    // Foreign key constraint violation
    else if (err.code === 'P2003') {
      message = 'Related record not found';
    }
    // Record not found
    else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'Record not found';
    }
    else {
      message = 'Database operation failed';
    }
  }
  // Prisma validation errors
  else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = 'Invalid data provided';
  }
  // Validation errors (Zod, Joi, etc)
  else if (err.name === 'ZodError') {
    statusCode = 400;
    message = 'Validation error';
    errors = (err as any).errors;
  }

  // Log error in development
  if (config.nodeEnv === 'development') {
    console.error('Error:', {
      name: err.name,
      message: err.message,
      stack: err.stack,
      statusCode
    });
  }

  // Send response
  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(config.nodeEnv === 'development' && { stack: err.stack })
  });
};
