/**
 * Academic Year Controller
 * Handle CRUD operations untuk academic years
 */

import { Response } from 'express';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middlewares/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { ApiResponseHelper } from '../utils/ApiResponse';
import prisma from '../config/database';

/**
 * @route   GET /api/academic/years
 * @desc    Get all academic years
 * @access  Private (Admin)
 */
export const getAcademicYears = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    page = 1,
    limit = 10,
    is_active
  } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  // Build where clause
  const where: any = {};

  if (is_active !== undefined) {
    where.is_active = is_active === 'true';
  }

  // Get total count
  const total = await prisma.academic_years.count({ where });

  // Get academic years
  const academicYears = await prisma.academic_years.findMany({
    where,
    skip,
    take: limitNum,
    orderBy: {
      created_at: 'desc'
    }
  });

  return ApiResponseHelper.successWithPagination(
    res,
    academicYears,
    {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    },
    'Academic years retrieved successfully'
  );
});

/**
 * @route   GET /api/academic/years/active
 * @desc    Get active academic year
 * @access  Private
 */
export const getActiveAcademicYear = asyncHandler(async (req: AuthRequest, res: Response) => {
  const academicYear = await prisma.academic_years.findFirst({
    where: { is_active: true }
  });

  if (!academicYear) {
    throw ApiError.notFound('No active academic year found');
  }

  return ApiResponseHelper.success(
    res,
    academicYear,
    'Active academic year retrieved successfully'
  );
});

/**
 * @route   GET /api/academic/years/:id
 * @desc    Get academic year by ID
 * @access  Private (Admin)
 */
export const getAcademicYearById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const academicYear = await prisma.academic_years.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          classes: true,
          teacher_assignments: true
        }
      }
    }
  });

  if (!academicYear) {
    throw ApiError.notFound('Academic year not found');
  }

  return ApiResponseHelper.success(
    res,
    academicYear,
    'Academic year retrieved successfully'
  );
});

/**
 * @route   POST /api/academic/years
 * @desc    Create new academic year
 * @access  Private (Admin)
 */
export const createAcademicYear = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    name,
    semester1_start,
    semester1_end,
    semester2_start,
    semester2_end,
    is_active
  } = req.body;

  // Validation
  if (!name || !semester1_start || !semester1_end || !semester2_start || !semester2_end) {
    throw ApiError.badRequest('All semester dates are required');
  }

  // Check if name already exists
  const existingYear = await prisma.academic_years.findUnique({
    where: { name }
  });

  if (existingYear) {
    throw ApiError.conflict('Academic year with this name already exists');
  }

  // Validate dates
  const sem1Start = new Date(semester1_start);
  const sem1End = new Date(semester1_end);
  const sem2Start = new Date(semester2_start);
  const sem2End = new Date(semester2_end);

  if (sem1Start >= sem1End) {
    throw ApiError.badRequest('Semester 1 start date must be before end date');
  }

  if (sem2Start >= sem2End) {
    throw ApiError.badRequest('Semester 2 start date must be before end date');
  }

  if (sem1End >= sem2Start) {
    throw ApiError.badRequest('Semester 1 must end before Semester 2 starts');
  }

  // If is_active is true, set all other academic years to inactive
  if (is_active) {
    await prisma.academic_years.updateMany({
      where: { is_active: true },
      data: { is_active: false }
    });
  }

  // Create academic year
  const academicYear = await prisma.academic_years.create({
    data: {
      name,
      semester1_start: sem1Start,
      semester1_end: sem1End,
      semester2_start: sem2Start,
      semester2_end: sem2End,
      is_active: is_active || false
    }
  });

  return ApiResponseHelper.created(
    res,
    academicYear,
    'Academic year created successfully'
  );
});

/**
 * @route   PUT /api/academic/years/:id
 * @desc    Update academic year
 * @access  Private (Admin)
 */
export const updateAcademicYear = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const {
    name,
    semester1_start,
    semester1_end,
    semester2_start,
    semester2_end,
    is_active
  } = req.body;

  // Check if academic year exists
  const existingYear = await prisma.academic_years.findUnique({
    where: { id }
  });

  if (!existingYear) {
    throw ApiError.notFound('Academic year not found');
  }

  // Check if name already exists (if changed)
  if (name && name !== existingYear.name) {
    const nameExists = await prisma.academic_years.findUnique({
      where: { name }
    });

    if (nameExists) {
      throw ApiError.conflict('Academic year with this name already exists');
    }
  }

  // Validate dates if provided
  if (semester1_start || semester1_end || semester2_start || semester2_end) {
    const sem1Start = semester1_start ? new Date(semester1_start) : existingYear.semester1_start;
    const sem1End = semester1_end ? new Date(semester1_end) : existingYear.semester1_end;
    const sem2Start = semester2_start ? new Date(semester2_start) : existingYear.semester2_start;
    const sem2End = semester2_end ? new Date(semester2_end) : existingYear.semester2_end;

    if (sem1Start >= sem1End) {
      throw ApiError.badRequest('Semester 1 start date must be before end date');
    }

    if (sem2Start >= sem2End) {
      throw ApiError.badRequest('Semester 2 start date must be before end date');
    }

    if (sem1End >= sem2Start) {
      throw ApiError.badRequest('Semester 1 must end before Semester 2 starts');
    }
  }

  // If is_active is true, set all other academic years to inactive
  if (is_active && !existingYear.is_active) {
    await prisma.academic_years.updateMany({
      where: { 
        is_active: true,
        id: { not: id }
      },
      data: { is_active: false }
    });
  }

  // Prepare update data
  const updateData: any = {};
  if (name) updateData.name = name;
  if (semester1_start) updateData.semester1_start = new Date(semester1_start);
  if (semester1_end) updateData.semester1_end = new Date(semester1_end);
  if (semester2_start) updateData.semester2_start = new Date(semester2_start);
  if (semester2_end) updateData.semester2_end = new Date(semester2_end);
  if (is_active !== undefined) updateData.is_active = is_active;

  // Update academic year
  const academicYear = await prisma.academic_years.update({
    where: { id },
    data: updateData
  });

  return ApiResponseHelper.success(
    res,
    academicYear,
    'Academic year updated successfully'
  );
});

/**
 * @route   DELETE /api/academic/years/:id
 * @desc    Delete academic year
 * @access  Private (Admin)
 */
export const deleteAcademicYear = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Check if academic year exists
  const academicYear = await prisma.academic_years.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          classes: true,
          teacher_assignments: true
        }
      }
    }
  });

  if (!academicYear) {
    throw ApiError.notFound('Academic year not found');
  }

  // Check if academic year has relations
  if (academicYear._count.classes > 0 || academicYear._count.teacher_assignments > 0) {
    throw ApiError.badRequest(
      'Cannot delete academic year with existing classes or teacher assignments'
    );
  }

  // Delete academic year
  await prisma.academic_years.delete({
    where: { id }
  });

  return ApiResponseHelper.success(
    res,
    null,
    'Academic year deleted successfully'
  );
});

/**
 * @route   POST /api/academic/years/:id/activate
 * @desc    Set academic year as active
 * @access  Private (Admin)
 */
export const activateAcademicYear = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Check if academic year exists
  const academicYear = await prisma.academic_years.findUnique({
    where: { id }
  });

  if (!academicYear) {
    throw ApiError.notFound('Academic year not found');
  }

  // Set all other academic years to inactive
  await prisma.academic_years.updateMany({
    where: { is_active: true },
    data: { is_active: false }
  });

  // Set this academic year as active
  const updatedYear = await prisma.academic_years.update({
    where: { id },
    data: { is_active: true }
  });

  return ApiResponseHelper.success(
    res,
    updatedYear,
    'Academic year activated successfully'
  );
});
