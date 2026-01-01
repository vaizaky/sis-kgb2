/**
 * User Controller
 * Handle CRUD operations untuk users
 */

import { Response } from 'express';
import bcrypt from 'bcrypt';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middlewares/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { ApiResponseHelper } from '../utils/ApiResponse';
import prisma from '../config/database';
import { Role, Gender, Religion, StudentStatus, TeacherStatus } from '@prisma/client';

/**
 * @route   GET /api/users
 * @desc    Get all users dengan pagination & filter
 * @access  Private (Admin)
 */
export const getUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    page = 1,
    limit = 10,
    search = '',
    role,
    is_active,
    class_id,
    major_id
  } = req.query;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  // Build where clause
  const where: any = {};

  // Search by username, full_name, email, nik, nisn, nuptk
  if (search) {
    where.OR = [
      { username: { contains: search as string, mode: 'insensitive' } },
      { full_name: { contains: search as string, mode: 'insensitive' } },
      { email: { contains: search as string, mode: 'insensitive' } },
      { nik: { contains: search as string, mode: 'insensitive' } },
      { nisn: { contains: search as string, mode: 'insensitive' } },
      { nuptk: { contains: search as string, mode: 'insensitive' } }
    ];
  }

  // Filter by role
  if (role) {
    where.role = role as Role;
  }

  // Filter by is_active
  if (is_active !== undefined) {
    where.is_active = is_active === 'true';
  }

  // Filter by class_id terlebih dahulu
  if (class_id) {
    where.class_id = class_id as string;
  } else if (major_id) {
    // Filter by major_id (hanya jika class_id tidak ada)
    // Ambil semua class_id yang memiliki major_id tertentu
    try {
      const classesWithMajor = await prisma.classes.findMany({
        where: { major_id: major_id as string },
        select: { id: true }
      });
      
      const classIds = classesWithMajor.map(c => c.id);
      
      if (classIds.length > 0) {
        where.class_id = { in: classIds };
      } else {
        // Jika tidak ada kelas dengan major tersebut, return empty result
        where.class_id = 'tidak-ada-kelas-dengan-major-ini';
      }
    } catch (error) {
      console.error('Error fetching classes by major:', error);
      // Jika error, skip filter major_id
    }
  }

  // Get total count
  const total = await prisma.users.count({ where });

  // Get users
  const users = await prisma.users.findMany({
    where,
    skip,
    take: limitNum,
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
      phone: true,
      is_active: true,
      student_status: true,
      teacher_status: true,
      created_at: true,
      class_id: true,
      class: {
        select: {
          id: true,
          name: true,
          level: true,
          major: {
            select: {
              code: true,
              name: true
            }
          }
        }
      }
    },
    orderBy: role === 'STUDENT' ? [
      { class: { level: 'asc' } },
      { class: { major: { name: 'asc' } } },
      { class: { name: 'asc' } },
      { full_name: 'asc' }
    ] : [
      { role: 'asc' },
      { full_name: 'asc' }
    ]
  });

  return ApiResponseHelper.successWithPagination(
    res,
    users,
    {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    },
    'Users retrieved successfully'
  );
});

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Private (Admin)
 */
export const getUserById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Non-admin hanya bisa akses data diri sendiri
  if (req.user?.role !== 'ADMIN' && req.user?.id !== id) {
    throw ApiError.forbidden('You can only access your own profile');
  }

  const user = await prisma.users.findUnique({
    where: { id },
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
      rt: true,
      rw: true,
      village: true,
      district: true,
      city: true,
      province: true,
      postal_code: true,
      father_name: true,
      father_nik: true,
      father_job: true,
      father_education: true,
      father_income: true,
      mother_name: true,
      mother_nik: true,
      mother_job: true,
      mother_education: true,
      mother_income: true,
      guardian_name: true,
      guardian_phone: true,
      teacher_status: true,
      rank: true,
      appointment_date: true,
      appointment_sk: true,
      last_education: true,
      study_field: true,
      educator_cert: true,
      cert_number: true,
      additional_task: true,
      student_status: true,
      entry_date: true,
      exit_date: true,
      is_kip_recipient: true,
      kip_number: true,
      photo_url: true,
      is_active: true,
      last_login: true,
      created_at: true,
      updated_at: true,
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
          },
          academic_year: {
            select: {
              id: true,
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
    'User retrieved successfully'
  );
});

/**
 * @route   POST /api/users
 * @desc    Create new user
 * @access  Private (Admin)
 */
export const createUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    username,
    email,
    password,
    role,
    full_name,
    nik,
    nisn,
    nuptk,
    nis,
    gender,
    birth_place,
    birth_date,
    religion,
    phone,
    address,
    class_id,
    // Tambahkan field lain sesuai kebutuhan
    ...otherFields
  } = req.body;

  // Validation
  if (!username || !password || !role || !full_name) {
    throw ApiError.badRequest('Username, password, role, and full_name are required');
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
  const existingUsername = await prisma.users.findUnique({
    where: { username }
  });

  if (existingUsername) {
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

  // Check if NIK already exists (if provided)
  if (nik) {
    const existingNik = await prisma.users.findFirst({
      where: { nik }
    });

    if (existingNik) {
      throw ApiError.conflict('NIK already exists');
    }
  }

  // Check if NISN already exists (if provided and role is STUDENT)
  if (nisn && role === 'STUDENT') {
    const existingNisn = await prisma.users.findFirst({
      where: { nisn }
    });

    if (existingNisn) {
      throw ApiError.conflict('NISN already exists');
    }
  }

  // Check if NUPTK already exists (if provided and role is TEACHER)
  if (nuptk && role === 'TEACHER') {
    const existingNuptk = await prisma.users.findFirst({
      where: { nuptk }
    });

    if (existingNuptk) {
      throw ApiError.conflict('NUPTK already exists');
    }
  }

  // Validate class exists (if provided)
  if (class_id) {
    const classExists = await prisma.classes.findUnique({
      where: { id: class_id }
    });

    if (!classExists) {
      throw ApiError.notFound('Class not found');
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
      role,
      full_name,
      nik: nik || null,
      nisn: nisn || null,
      nuptk: nuptk || null,
      nis: nis || null,
      gender: gender || null,
      birth_place: birth_place || null,
      birth_date: birth_date ? new Date(birth_date) : null,
      religion: religion || null,
      phone: phone || null,
      address: address || null,
      class_id: class_id || null,
      is_active: true,
      ...otherFields
    },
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
      phone: true,
      is_active: true,
      created_at: true,
      class: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  return ApiResponseHelper.created(
    res,
    user,
    'User created successfully'
  );
});

/**
 * @route   PUT /api/users/:id
 * @desc    Update user
 * @access  Private (Admin)
 */
export const updateUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const {
    username,
    email,
    password,
    full_name,
    nik,
    nisn,
    nuptk,
    nis,
    gender,
    birth_place,
    birth_date,
    religion,
    phone,
    address,
    class_id,
    is_active,
    ...otherFields
  } = req.body;

  // Non-admin hanya bisa update data diri sendiri
  if (req.user?.role !== 'ADMIN' && req.user?.id !== id) {
    throw ApiError.forbidden('You can only update your own profile');
  }

  // Check if user exists
  const existingUser = await prisma.users.findUnique({
    where: { id }
  });

  if (!existingUser) {
    throw ApiError.notFound('User not found');
  }

  // Check if username already exists (if changed)
  if (username && username !== existingUser.username) {
    const usernameExists = await prisma.users.findUnique({
      where: { username }
    });

    if (usernameExists) {
      throw ApiError.conflict('Username already exists');
    }
  }

  // Check if email already exists (if changed)
  if (email && email !== existingUser.email) {
    const emailExists = await prisma.users.findUnique({
      where: { email }
    });

    if (emailExists) {
      throw ApiError.conflict('Email already exists');
    }
  }

  // Validate class exists (if provided)
  if (class_id) {
    const classExists = await prisma.classes.findUnique({
      where: { id: class_id }
    });

    if (!classExists) {
      throw ApiError.notFound('Class not found');
    }
  }

  // Prepare update data
  const updateData: any = {
    ...(username && { username }),
    ...(email !== undefined && { email: email || null }),
    ...(full_name && { full_name }),
    ...(nik !== undefined && { nik: nik || null }),
    ...(nisn !== undefined && { nisn: nisn || null }),
    ...(nuptk !== undefined && { nuptk: nuptk || null }),
    ...(nis !== undefined && { nis: nis || null }),
    ...(gender !== undefined && { gender: gender || null }),
    ...(birth_place !== undefined && { birth_place: birth_place || null }),
    ...(birth_date !== undefined && { birth_date: birth_date ? new Date(birth_date) : null }),
    ...(religion !== undefined && { religion: religion || null }),
    ...(phone !== undefined && { phone: phone || null }),
    ...(address !== undefined && { address: address || null }),
    ...(class_id !== undefined && { class_id: class_id || null }),
    ...(is_active !== undefined && { is_active }),
    ...otherFields
  };

  // Convert date fields in otherFields to Date objects
  if (otherFields.appointment_date !== undefined) {
    updateData.appointment_date = otherFields.appointment_date ? new Date(otherFields.appointment_date) : null;
  }
  if (otherFields.entry_date !== undefined) {
    updateData.entry_date = otherFields.entry_date ? new Date(otherFields.entry_date) : null;
  }
  if (otherFields.exit_date !== undefined) {
    updateData.exit_date = otherFields.exit_date ? new Date(otherFields.exit_date) : null;
  }

  // Hash password if provided
  if (password) {
    if (password.length < 8) {
      throw ApiError.badRequest('Password must be at least 8 characters');
    }
    updateData.password = await bcrypt.hash(password, 10);
  }

  // Update user
  const user = await prisma.users.update({
    where: { id },
    data: updateData,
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
      phone: true,
      is_active: true,
      updated_at: true,
      class: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  return ApiResponseHelper.success(
    res,
    user,
    'User updated successfully'
  );
});

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user
 * @access  Private (Admin)
 */
export const deleteUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Check if user exists
  const user = await prisma.users.findUnique({
    where: { id }
  });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  // Prevent deleting own account
  if (req.user && req.user.id === id) {
    throw ApiError.badRequest('Cannot delete your own account');
  }

  // Delete user
  await prisma.users.delete({
    where: { id }
  });

  return ApiResponseHelper.success(
    res,
    null,
    'User deleted successfully'
  );
});

/**
 * @route   GET /api/users/stats
 * @desc    Get user statistics
 * @access  Private (Admin)
 */
export const getUserStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const [
    totalUsers,
    totalAdmins,
    totalTeachers,
    totalStudents,
    activeUsers,
    inactiveUsers,
    totalClasses,
    totalSubjects,
    totalAssignments,
    totalMajors
  ] = await Promise.all([
    prisma.users.count(),
    prisma.users.count({ where: { role: 'ADMIN' } }),
    prisma.users.count({ where: { role: 'TEACHER' } }),
    prisma.users.count({ where: { role: 'STUDENT' } }),
    prisma.users.count({ where: { is_active: true } }),
    prisma.users.count({ where: { is_active: false } }),
    prisma.classes.count(),
    prisma.subjects.count(),
    prisma.assignments.count(),
    prisma.majors.count()
  ]);

  // Count grouped teacher assignments (teacher + subject + academic_year)
  const groupedAssignmentsQuery = `
    SELECT COUNT(*) AS cnt FROM (
      SELECT teacher_id, subject_id, academic_year_id
      FROM teacher_assignments
      GROUP BY teacher_id, subject_id, academic_year_id
    ) sub
  `;
  const groupedResult: any = await prisma.$queryRawUnsafe(groupedAssignmentsQuery);
  const totalTeacherAssignments = Number(groupedResult[0]?.cnt || 0);

  const stats = {
    totalUsers,
    totalAdmins,
    totalTeachers,
    totalStudents,
    activeUsers,
    inactiveUsers,
    totalClasses,
    totalSubjects,
    totalAssignments,
    totalTeacherAssignments,
    totalMajors
  };

  return ApiResponseHelper.success(
    res,
    stats,
    'User statistics retrieved successfully'
  );
});
