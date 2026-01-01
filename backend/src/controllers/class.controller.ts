/**
 * Class Controller
 * Handle CRUD operations untuk classes (kelas)
 */

import { Response } from 'express';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middlewares/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { ApiResponseHelper } from '../utils/ApiResponse';
import prisma from '../config/database';
import { ClassLevel } from '@prisma/client';

/**
 * @route   GET /api/classes
 * @desc    Get all classes
 * @access  Private
 */
export const getClasses = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    page = 1,
    limit = 10,
    search = '',
    level,
    major_id,
    academic_year_id,
    is_active
  } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  // Build where clause
  const where: any = {};

  if (search) {
    where.name = { contains: search as string, mode: 'insensitive' };
  }

  if (level !== undefined && level !== '') {
    const lv = (level as string).toUpperCase()
    // Accept only valid enum values to avoid Prisma validation errors
    const validLevels = ['X', 'XI', 'XII']
    if (validLevels.includes(lv)) {
      where.level = lv as ClassLevel;
    } else {
      // ignore invalid level values to prevent Prisma validation errors
      console.warn(`Ignored invalid class level query param: ${level}`)
    }
  }

  if (major_id && major_id !== '') {
    where.major_id = major_id as string;
  }

  if (academic_year_id && academic_year_id !== '') {
    where.academic_year_id = academic_year_id as string;
  }

  if (req.query.homeroom_teacher_id && req.query.homeroom_teacher_id !== '') {
    where.homeroom_teacher_id = req.query.homeroom_teacher_id as string;
  }

  if (is_active !== undefined) {
    where.is_active = is_active === 'true';
  }

  // Log incoming query for debugging when requests fail
  console.debug('GET /api/classes query:', req.query)

  // Query DB with defensive error handling for validation errors
  let total: number
  let classes: any[]

  try {
    total = await prisma.classes.count({ where });

    classes = await prisma.classes.findMany({
      where,
      skip,
      take: limitNum,
      include: {
        major: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        academic_year: {
          select: {
            id: true,
            name: true,
            is_active: true
          }
        },
        _count: {
          select: {
            students: true,
            teacher_assignments: true
          }
        }
      },
      orderBy: [
        { level: 'asc' },
        { major: { name: 'asc' } },
        { name: 'asc' }
      ]
    });

    // Fetch homeroom teachers for all classes
    const classesWithTeachers = await Promise.all(
      classes.map(async (cls) => {
        let homeroomTeacher = null;
        if (cls.homeroom_teacher_id) {
          homeroomTeacher = await prisma.users.findUnique({
            where: { id: cls.homeroom_teacher_id },
            select: {
              id: true,
              full_name: true,
              nuptk: true
            }
          });
        }
        return {
          ...cls,
          homeroom_teacher: homeroomTeacher
        };
      })
    );

    classes = classesWithTeachers;
  } catch (err) {
    console.error('Classes query error:', err, 'query:', req.query)
    // Write to log file for debugging
    try {
      const fs = require('fs')
      const path = require('path')
      const logPath = path.resolve(__dirname, '../../logs/classes_errors.log')
      fs.appendFileSync(logPath, `${new Date().toISOString()} CLASSES_QUERY_ERROR ${(err as any).stack || err}\nQUERY ${JSON.stringify(req.query)}\n`)
    } catch (e) {
      console.warn('Failed to write classes error log', e)
    }

    throw ApiError.badRequest('Invalid query parameters for classes')
  }

  return ApiResponseHelper.successWithPagination(
    res,
    classes,
    {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    },
    'Classes retrieved successfully'
  );
});

/**
 * @route   GET /api/classes/:id
 * @desc    Get class by ID
 * @access  Private
 */
export const getClassById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const classData = await prisma.classes.findUnique({
    where: { id },
    include: {
      major: {
        select: {
          id: true,
          code: true,
          name: true
        }
      },
      academic_year: {
        select: {
          id: true,
          name: true,
          is_active: true
        }
      },
      students: {
        select: {
          id: true,
          username: true,
          full_name: true,
          nis: true,
          nisn: true,
          gender: true,
          is_active: true
        },
        orderBy: {
          full_name: 'asc'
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
          subject: {
            select: {
              id: true,
              code: true,
              name: true
            }
          },
          kkm: true
        }
      },
      _count: {
        select: {
          students: true,
          teacher_assignments: true
        }
      }
    }
  });

  if (!classData) {
    throw ApiError.notFound('Class not found');
  }

  // Fetch homeroom teacher manually if exists
  let homeroomTeacher = null;
  if (classData.homeroom_teacher_id) {
    homeroomTeacher = await prisma.users.findUnique({
      where: { id: classData.homeroom_teacher_id },
      select: {
        id: true,
        full_name: true,
        nuptk: true
      }
    });
  }

  // Add homeroom teacher to response
  const response = {
    ...classData,
    homeroom_teacher: homeroomTeacher
  };

  return ApiResponseHelper.success(
    res,
    response,
    'Class retrieved successfully'
  );
});

/**
 * @route   POST /api/classes
 * @desc    Create new class
 * @access  Private (Admin)
 */
export const createClass = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    name,
    level,
    major_id,
    academic_year_id,
    homeroom_teacher_id
  } = req.body;

  // Validation
  if (!name || !level || !major_id || !academic_year_id) {
    throw ApiError.badRequest('Name, level, major_id, and academic_year_id are required');
  }

  // Validate major exists
  const majorExists = await prisma.majors.findUnique({
    where: { id: major_id }
  });

  if (!majorExists) {
    throw ApiError.notFound('Major not found');
  }

  // Validate academic year exists
  const academicYearExists = await prisma.academic_years.findUnique({
    where: { id: academic_year_id }
  });

  if (!academicYearExists) {
    throw ApiError.notFound('Academic year not found');
  }

  // Validate homeroom teacher exists (if provided)
  if (homeroom_teacher_id) {
    const teacherExists = await prisma.users.findFirst({
      where: {
        id: homeroom_teacher_id,
        role: 'TEACHER'
      }
    });

    if (!teacherExists) {
      throw ApiError.notFound('Teacher not found');
    }
  }

  // Check if class name already exists for this academic year
  const existingClass = await prisma.classes.findFirst({
    where: {
      name,
      academic_year_id
    }
  });

  if (existingClass) {
    throw ApiError.conflict('Class with this name already exists for this academic year');
  }

  // Create class
  const classData = await prisma.classes.create({
    data: {
      name,
      level,
      major_id,
      academic_year_id,
      homeroom_teacher_id: homeroom_teacher_id || null,
      is_active: true
    },
    include: {
      major: {
        select: {
          id: true,
          code: true,
          name: true
        }
      },
      academic_year: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  return ApiResponseHelper.created(
    res,
    classData,
    'Class created successfully'
  );
});

/**
 * @route   PUT /api/classes/:id
 * @desc    Update class
 * @access  Private (Admin)
 */
export const updateClass = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const {
    name,
    level,
    major_id,
    academic_year_id,
    homeroom_teacher_id,
    is_active
  } = req.body;

  // Check if class exists
  const existingClass = await prisma.classes.findUnique({
    where: { id }
  });

  if (!existingClass) {
    throw ApiError.notFound('Class not found');
  }

  // Validate major exists (if provided)
  if (major_id) {
    const majorExists = await prisma.majors.findUnique({
      where: { id: major_id }
    });

    if (!majorExists) {
      throw ApiError.notFound('Major not found');
    }
  }

  // Validate academic year exists (if provided)
  if (academic_year_id) {
    const academicYearExists = await prisma.academic_years.findUnique({
      where: { id: academic_year_id }
    });

    if (!academicYearExists) {
      throw ApiError.notFound('Academic year not found');
    }
  }

  // Validate homeroom teacher exists (if provided)
  if (homeroom_teacher_id) {
    const teacherExists = await prisma.users.findFirst({
      where: {
        id: homeroom_teacher_id,
        role: 'TEACHER'
      }
    });

    if (!teacherExists) {
      throw ApiError.notFound('Teacher not found');
    }
  }

  // Check if class name already exists (if changed)
  if (name && name !== existingClass.name) {
    const nameExists = await prisma.classes.findFirst({
      where: {
        name,
        academic_year_id: academic_year_id || existingClass.academic_year_id,
        id: { not: id }
      }
    });

    if (nameExists) {
      throw ApiError.conflict('Class with this name already exists for this academic year');
    }
  }

  // Prepare update data
  const updateData: any = {};
  if (name !== undefined) updateData.name = name;
  if (level !== undefined) updateData.level = level;
  if (major_id !== undefined) updateData.major_id = major_id;
  if (academic_year_id !== undefined) updateData.academic_year_id = academic_year_id;
  if (homeroom_teacher_id !== undefined) {
    updateData.homeroom_teacher_id = homeroom_teacher_id === '' ? null : homeroom_teacher_id;
  }
  if (is_active !== undefined) updateData.is_active = is_active;

  // Update class
  const classData = await prisma.classes.update({
    where: { id },
    data: updateData,
    include: {
      major: {
        select: {
          id: true,
          code: true,
          name: true
        }
      },
      academic_year: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  return ApiResponseHelper.success(
    res,
    classData,
    'Class updated successfully'
  );
});

/**
 * @route   DELETE /api/classes/:id
 * @desc    Delete class
 * @access  Private (Admin)
 */
export const deleteClass = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Check if class exists
  const classData = await prisma.classes.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          students: true,
          teacher_assignments: true
        }
      }
    }
  });

  if (!classData) {
    throw ApiError.notFound('Class not found');
  }

  // Check if class has students
  if (classData._count.students > 0) {
    throw ApiError.badRequest(
      'Cannot delete class with students. Please reassign students first.'
    );
  }

  // Check if class has teacher assignments
  if (classData._count.teacher_assignments > 0) {
    throw ApiError.badRequest(
      'Cannot delete class with teacher assignments. Please delete assignments first.'
    );
  }

  // Delete class
  await prisma.classes.delete({
    where: { id }
  });

  return ApiResponseHelper.success(
    res,
    null,
    'Class deleted successfully'
  );
});
