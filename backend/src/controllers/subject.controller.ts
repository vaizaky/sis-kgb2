/**
 * Subject Controller
 * Handle CRUD operations untuk subjects (mata pelajaran)
 */

import { Response } from 'express';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middlewares/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { ApiResponseHelper } from '../utils/ApiResponse';
import prisma from '../config/database';
import { SubjectCategory } from '@prisma/client';

/**
 * @route   GET /api/subjects
 * @desc    Get all subjects
 * @access  Private
 */
export const getSubjects = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    page = 1,
    limit = 10,
    search = '',
    category,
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

  if (category) {
    where.category = category as SubjectCategory;
  }

  if (is_active !== undefined) {
    where.is_active = is_active === 'true';
  }

  // Get total count
  const total = await prisma.subjects.count({ where });

  // Get subjects
  const subjects = await prisma.subjects.findMany({
    where,
    skip,
    take: limitNum,
    include: {
      parent: {
        select: {
          id: true,
          code: true,
          name: true
        }
      },
      children: {
        select: {
          id: true,
          code: true,
          name: true,
          category: true
        }
      },
      _count: {
        select: {
          teacher_assignments: true,
          children: true
        }
      }
    },
    orderBy: {
      name: 'asc'
    }
  });

  return ApiResponseHelper.successWithPagination(
    res,
    subjects,
    {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    },
    'Subjects retrieved successfully'
  );
});

/**
 * @route   GET /api/subjects/:id
 * @desc    Get subject by ID
 * @access  Private
 */
export const getSubjectById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const subject = await prisma.subjects.findUnique({
    where: { id },
    include: {
      parent: {
        select: {
          id: true,
          code: true,
          name: true,
          category: true
        }
      },
      children: {
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          is_active: true
        }
      },
      teacher_assignments: {
        select: {
          id: true,
          teacher: {
            select: {
              id: true,
              full_name: true,
              nuptk: true
            }
          },
          class: {
            select: {
              id: true,
              name: true,
              level: true
            }
          },
          kkm: true
        }
      },
      _count: {
        select: {
          teacher_assignments: true,
          children: true
        }
      }
    }
  });

  if (!subject) {
    throw ApiError.notFound('Subject not found');
  }

  return ApiResponseHelper.success(
    res,
    subject,
    'Subject retrieved successfully'
  );
});

/**
 * @route   POST /api/subjects
 * @desc    Create new subject
 * @access  Private (Admin)
 */
export const createSubject = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { code, name, category, description, parent_id } = req.body;

  // Validation
  if (!code || !name) {
    throw ApiError.badRequest('Code and name are required');
  }

  // Check if code already exists
  const existingCode = await prisma.subjects.findUnique({
    where: { code }
  });

  if (existingCode) {
    throw ApiError.conflict('Subject code already exists');
  }

  // Validate parent exists (if provided)
  if (parent_id) {
    const parentExists = await prisma.subjects.findUnique({
      where: { id: parent_id }
    });

    if (!parentExists) {
      throw ApiError.notFound('Parent subject not found');
    }
  }

  // Create subject
  const subject = await prisma.subjects.create({
    data: {
      code: code.toUpperCase(),
      name,
      category: category || 'UMUM',
      description: description || null,
      parent_id: parent_id || null,
      is_active: true
    },
    include: {
      parent: {
        select: {
          id: true,
          code: true,
          name: true
        }
      }
    }
  });

  return ApiResponseHelper.created(
    res,
    subject,
    'Subject created successfully'
  );
});

/**
 * @route   PUT /api/subjects/:id
 * @desc    Update subject
 * @access  Private (Admin)
 */
export const updateSubject = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { code, name, category, description, parent_id, is_active } = req.body;

  // Check if subject exists
  const existingSubject = await prisma.subjects.findUnique({
    where: { id }
  });

  if (!existingSubject) {
    throw ApiError.notFound('Subject not found');
  }

  // Check if code already exists (if changed)
  if (code && code !== existingSubject.code) {
    const codeExists = await prisma.subjects.findUnique({
      where: { code: code.toUpperCase() }
    });

    if (codeExists) {
      throw ApiError.conflict('Subject code already exists');
    }
  }

  // Validate parent exists (if provided)
  if (parent_id) {
    // Prevent self-reference
    if (parent_id === id) {
      throw ApiError.badRequest('Subject cannot be its own parent');
    }

    const parentExists = await prisma.subjects.findUnique({
      where: { id: parent_id }
    });

    if (!parentExists) {
      throw ApiError.notFound('Parent subject not found');
    }
  }

  // Prepare update data
  const updateData: any = {};
  if (code) updateData.code = code.toUpperCase();
  if (name) updateData.name = name;
  if (category) updateData.category = category;
  if (description !== undefined) updateData.description = description || null;
  if (parent_id !== undefined) updateData.parent_id = parent_id || null;
  if (is_active !== undefined) updateData.is_active = is_active;

  // Update subject
  const subject = await prisma.subjects.update({
    where: { id },
    data: updateData,
    include: {
      parent: {
        select: {
          id: true,
          code: true,
          name: true
        }
      }
    }
  });

  return ApiResponseHelper.success(
    res,
    subject,
    'Subject updated successfully'
  );
});

/**
 * @route   DELETE /api/subjects/:id
 * @desc    Delete subject
 * @access  Private (Admin)
 */
export const deleteSubject = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Check if subject exists
  const subject = await prisma.subjects.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          teacher_assignments: true,
          children: true
        }
      }
    }
  });

  if (!subject) {
    throw ApiError.notFound('Subject not found');
  }

  // Check if subject has relations
  if (subject._count.teacher_assignments > 0) {
    throw ApiError.badRequest(
      'Cannot delete subject with existing teacher assignments'
    );
  }

  if (subject._count.children > 0) {
    throw ApiError.badRequest(
      'Cannot delete subject with child subjects. Please delete child subjects first.'
    );
  }

  // Delete subject
  await prisma.subjects.delete({
    where: { id }
  });

  return ApiResponseHelper.success(
    res,
    null,
    'Subject deleted successfully'
  );
});
