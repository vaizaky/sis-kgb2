/**
 * Authentication Controller
 * Handle login, register, logout, refresh token
 */

import { Response } from 'express';
import bcrypt from 'bcrypt';
import { AuthRequest, LoginCredentials, RegisterData } from '../types';
import { asyncHandler } from '../middlewares/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { ApiResponseHelper } from '../utils/ApiResponse';
import { JwtHelper } from '../utils/jwt';
import prisma from '../config/database';

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
export const login = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { username, password } = req.body as LoginCredentials;

  // Validation
  if (!username || !password) {
    throw ApiError.badRequest('Username and password are required');
  }

  // Find user
  const user = await prisma.users.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      email: true,
      password: true,
      role: true,
      full_name: true,
      is_active: true,
      class_id: true
    }
  });

  if (!user) {
    throw ApiError.unauthorized('Invalid username or password');
  }

  // Check if user is active
  if (!user.is_active) {
    throw ApiError.forbidden('Your account is inactive. Please contact administrator');
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid username or password');
  }

  // Generate tokens
  const payload = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    full_name: user.full_name
  };

  const accessToken = JwtHelper.generateAccessToken(payload);
  const refreshToken = JwtHelper.generateRefreshToken(payload);

  // Update last login
  await prisma.users.update({
    where: { id: user.id },
    data: { last_login: new Date() }
  });

  // Send response
  return ApiResponseHelper.success(
    res,
    {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        full_name: user.full_name,
        class_id: user.class_id
      },
      accessToken,
      refreshToken
    },
    'Login successful'
  );
});

/**
 * @route   POST /api/auth/register
 * @desc    Register new user (Admin only)
 * @access  Private (Admin)
 */
export const register = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { username, email, password, full_name, role } = req.body as RegisterData;

  // Validation
  if (!username || !password || !full_name || !role) {
    throw ApiError.badRequest('Username, password, full_name, and role are required');
  }

  // Validate username length
  if (username.length < 3) {
    throw ApiError.badRequest('Username must be at least 3 characters');
  }

  // Validate password length
  if (password.length < 8) {
    throw ApiError.badRequest('Password must be at least 8 characters');
  }

  // Check if username already exists
  const existingUser = await prisma.users.findUnique({
    where: { username }
  });

  if (existingUser) {
    throw ApiError.conflict('Username already exists');
  }

  // Check if email already exists (if provided)
  if (email) {
    const existingEmail = await prisma.users.findUnique({
      where: { email }
    });

    if (existingEmail) {
      throw ApiError.conflict('Email already exists');
    }
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create user
  const user = await prisma.users.create({
    data: {
      username,
      email: email || null,
      password: hashedPassword,
      full_name,
      role,
      is_active: true
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      full_name: true,
      is_active: true,
      created_at: true
    }
  });

  // Send response
  return ApiResponseHelper.created(
    res,
    user,
    'User registered successfully'
  );
});

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
export const refreshToken = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    throw ApiError.badRequest('Refresh token is required');
  }

  // Verify refresh token
  const decoded = JwtHelper.verifyRefreshToken(token);

  // Check if user still exists and active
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

  // Generate new access token
  const payload = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    full_name: user.full_name
  };

  const newAccessToken = JwtHelper.generateAccessToken(payload);

  // Send response
  return ApiResponseHelper.success(
    res,
    {
      accessToken: newAccessToken
    },
    'Token refreshed successfully'
  );
});

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
export const getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }

  // Get full user data
  const user = await prisma.users.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      full_name: true,
      nik: true,
      nisn: true,
      nuptk: true,
      nis: true,
      gender: true,
      birth_place: true,
      birth_date: true,
      religion: true,
      phone: true,
      address: true,
      photo_url: true,
      is_active: true,
      last_login: true,
      created_at: true,
      class_id: true,
      class: {
        select: {
          id: true,
          name: true,
          level: true,
          major: {
            select: {
              id: true,
              code: true,
              name: true
            }
          }
        }
      }
    }
  });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  return ApiResponseHelper.success(
    res,
    user,
    'Profile retrieved successfully'
  );
});

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (client-side token removal)
 * @access  Private
 */
export const logout = asyncHandler(async (req: AuthRequest, res: Response) => {
  // Note: Dengan JWT, logout dilakukan di client-side dengan menghapus token
  // Jika menggunakan Redis untuk token blacklist, tambahkan logic di sini
  
  return ApiResponseHelper.success(
    res,
    null,
    'Logout successful'
  );
});

/**
 * @route   POST /api/auth/change-password
 * @desc    Change current user password (requires current password)
 * @access  Private
 */
export const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required')

  const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string }

  if (!currentPassword || !newPassword) {
    throw ApiError.badRequest('Current and new passwords are required')
  }

  if (newPassword.length < 8) {
    throw ApiError.badRequest('New password must be at least 8 characters')
  }

  // Fetch user from DB
  const user = await prisma.users.findUnique({ where: { id: req.user.id }, select: { id: true, password: true } })
  if (!user) throw ApiError.notFound('User not found')

  const isValid = await bcrypt.compare(currentPassword, user.password)
  if (!isValid) throw ApiError.unauthorized('Current password is incorrect')

  const hashed = await bcrypt.hash(newPassword, 10)
  await prisma.users.update({ where: { id: user.id }, data: { password: hashed } })

  return ApiResponseHelper.success(res, null, 'Password updated successfully')
});
