/**
 * Major Controller
 * Handle CRUD operations untuk majors (jurusan)
 */

import { Response } from 'express';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middlewares/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { ApiResponseHelper } from '../utils/ApiResponse';
import prisma from '../config/database';

/**
 * @route   GET /api/majors
 * @desc    Get all majors
 * @access  Private
 */
export const getMajors = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    page = 1,
    limit = 10,
    search = '',
    is_active
  } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  // Build where clause
  const where: any = {};

  if (search) {
    where.OR = [
      { code: { contains: search as string, mode: 'insensitive' } },
      { name: { contains: search as string, mode: 'insensitive' } }
    ];
  }

  if (is_active !== undefined) {
    where.is_active = is_active === 'true';
  }

  // Get total count
  const total = await prisma.majors.count({ where });

  // Get majors
  const majors = await prisma.majors.findMany({
    where,
    skip,
    take: limitNum,
    include: {
      _count: {
        select: {
          classes: true
        }
      }
    },
    orderBy: {
      name: 'asc'
    }
  });

  return ApiResponseHelper.successWithPagination(
    res,
    majors,
    {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    },
    'Majors retrieved successfully'
  );
});

/**
 * @route   GET /api/majors/:id
 * @desc    Get major by ID
 * @access  Private
 */
export const getMajorById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const major = await prisma.majors.findUnique({
    where: { id },
    include: {
      classes: {
        select: {
          id: true,
          name: true,
          level: true,
          academic_year: {
            select: {
              name: true
            }
          }
        }
      },
      _count: {
        select: {
          classes: true
        }
      }
    }
  });

  if (!major) {
    throw ApiError.notFound('Major not found');
  }

  return ApiResponseHelper.success(
    res,
    major,
    'Major retrieved successfully'
  );
});

/**
 * @route   POST /api/majors
 * @desc    Create new major
 * @access  Private (Admin)
 */
export const createMajor = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { code, name, description } = req.body;

  // Validation
  if (!code || !name) {
    throw ApiError.badRequest('Code and name are required');
  }

  // Check if code already exists
  const existingCode = await prisma.majors.findUnique({
    where: { code }
  });

  if (existingCode) {
    throw ApiError.conflict('Major code already exists');
  }

  // Create major
  const major = await prisma.majors.create({
    data: {
      code: code.toUpperCase(),
      name,
      description: description || null,
      is_active: true
    }
  });

  return ApiResponseHelper.created(
    res,
    major,
    'Major created successfully'
  );
});

/**
 * @route   PUT /api/majors/:id
 * @desc    Update major
 * @access  Private (Admin)
 */
export const updateMajor = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { code, name, description, is_active } = req.body;

  // Check if major exists
  const existingMajor = await prisma.majors.findUnique({
    where: { id }
  });

  if (!existingMajor) {
    throw ApiError.notFound('Major not found');
  }

  // Check if code already exists (if changed)
  if (code && code !== existingMajor.code) {
    const codeExists = await prisma.majors.findUnique({
      where: { code: code.toUpperCase() }
    });

    if (codeExists) {
      throw ApiError.conflict('Major code already exists');
    }
  }

  // Prepare update data
  const updateData: any = {};
  if (code) updateData.code = code.toUpperCase();
  if (name) updateData.name = name;
  if (description !== undefined) updateData.description = description || null;
  if (is_active !== undefined) updateData.is_active = is_active;

  // Update major
  const major = await prisma.majors.update({
    where: { id },
    data: updateData
  });

  return ApiResponseHelper.success(
    res,
    major,
    'Major updated successfully'
  );
});

/**
 * @route   DELETE /api/majors/:id
 * @desc    Delete major
 * @access  Private (Admin)
 */
export const deleteMajor = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Check if major exists
  const major = await prisma.majors.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          classes: true
        }
      }
    }
  });

  if (!major) {
    throw ApiError.notFound('Major not found');
  }

  // Check if major has classes
  if (major._count.classes > 0) {
    throw ApiError.badRequest(
      'Cannot delete major with existing classes. Please delete or reassign classes first.'
    );
  }

  // Delete major
  await prisma.majors.delete({
    where: { id }
  });

  return ApiResponseHelper.success(
    res,
    null,
    'Major deleted successfully'
  );
});
