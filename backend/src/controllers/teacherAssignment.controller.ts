import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/ApiError';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middlewares/asyncHandler';

const prisma = new PrismaClient();

export const getTeacherAssignments = asyncHandler(async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const { 
      page = '1', 
      limit = '10', 
      search = '',
      academic_year_id,
      teacher_id,
      subject_id,
      class_id
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};

    // If user is TEACHER, only show their assignments
    if (req.user?.role === 'TEACHER') {
      where.teacher_id = req.user.id;
    }

    if (search) {
      where.OR = [
        { teacher: { full_name: { contains: search as string, mode: 'insensitive' } } },
        { subject: { name: { contains: search as string, mode: 'insensitive' } } },
        { class: { name: { contains: search as string, mode: 'insensitive' } } }
      ];
    }

    if (academic_year_id && academic_year_id !== '') {
      where.academic_year_id = academic_year_id as string;
    }

    // Only allow admin to filter by teacher_id
    if (teacher_id && teacher_id !== '' && req.user?.role === 'ADMIN') {
      where.teacher_id = teacher_id as string;
    }

    if (subject_id && subject_id !== '') {
      where.subject_id = subject_id as string;
    }

    if (class_id && class_id !== '') {
      where.class_id = class_id as string;
    }

    // If client requests grouped view (group=true), perform server-side grouping and paginate groups
    if (req.query.group === 'true') {
      try {
        // Build base where conditions SQL fragments (simple implementation: only supports teacher_id, subject_id, academic_year_id, class_id)
        const params: any[] = []
        let whereClauses: string[] = []

        if ((req.query.academic_year_id as string) ) {
          params.push(req.query.academic_year_id as string)
          whereClauses.push(`ta.academic_year_id = $${params.length}`)
        }
        if ((req.query.teacher_id as string) ) {
          params.push(req.query.teacher_id as string)
          whereClauses.push(`ta.teacher_id = $${params.length}`)
        }
        if ((req.query.subject_id as string) ) {
          params.push(req.query.subject_id as string)
          whereClauses.push(`ta.subject_id = $${params.length}`)
        }
        if ((req.query.class_id as string) ) {
          params.push(req.query.class_id as string)
          whereClauses.push(`ta.class_id = $${params.length}`)
        }

        // Support search when grouping: match teacher name, subject name, or class name
        if ((req.query.search as string) && (req.query.search as string) !== '') {
          params.push(`%${req.query.search as string}%`)
          // use ILIKE for case-insensitive match
          whereClauses.push(`(u.full_name ILIKE $${params.length} OR s.name ILIKE $${params.length} OR c.name ILIKE $${params.length})`)
        }

        const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : ''

        // Count distinct groups (teacher + subject + academic year)
        const countQuery = `SELECT COUNT(*) AS cnt FROM (
          SELECT ta.teacher_id, ta.subject_id, ta.academic_year_id
          FROM teacher_assignments ta
          JOIN users u ON u.id = ta.teacher_id
          JOIN subjects s ON s.id = ta.subject_id
          JOIN classes c ON c.id = ta.class_id
          ${whereSql}
          GROUP BY ta.teacher_id, ta.subject_id, ta.academic_year_id
        ) sub`

        // Debug log incoming group params (also write to file for easier inspection)
        console.debug('GET /api/teacher-assignments (group) query:', req.query)
        console.debug('Group SQL whereSql:', whereSql, 'params:', params)
        try {
          const fs = require('fs')
          const path = require('path')
          const logPath = path.resolve(__dirname, '../../logs/teacher_assignments.log')
          fs.appendFileSync(logPath, `${new Date().toISOString()} GROUP QUERY ${JSON.stringify(req.query)} WHERE ${whereSql} PARAMS ${JSON.stringify(params)}\n`)
        } catch(e) {
          console.warn('Failed to write teacher_assignments log', e)
        }

        const countRes: any = await prisma.$queryRawUnsafe(countQuery, ...params)
        const groupsTotal = Number(countRes[0]?.cnt || 0)

        // Now fetch grouped rows with aggregated classes for each group
        const dataQuery = `SELECT
          ta.teacher_id,
          u.full_name as teacher_name,
          u.nuptk as nuptk,
          ta.subject_id,
          s.code as subject_code,
          s.name as subject_name,
          ta.academic_year_id,
          ay.name as academic_year_name,
          jsonb_agg(jsonb_build_object('assignment_id', ta.id, 'class_id', c.id, 'class_name', c.name, 'class_level', c.level, 'major_name', m.name) ORDER BY c.level, c.name) as classes
        FROM teacher_assignments ta
        JOIN users u ON u.id = ta.teacher_id
        JOIN subjects s ON s.id = ta.subject_id
        JOIN academic_years ay ON ay.id = ta.academic_year_id
        JOIN classes c ON c.id = ta.class_id
        JOIN majors m ON m.id = c.major_id
        ${whereSql}
        GROUP BY ta.teacher_id, u.full_name, u.nuptk, ta.subject_id, s.code, s.name, ta.academic_year_id, ay.name
        ORDER BY ay.name DESC, u.full_name ASC
        LIMIT ${limitNum} OFFSET ${skip}
        `

        const rows: any[] = await prisma.$queryRawUnsafe(dataQuery, ...params)

        // Transform rows into response shape similar to client grouping
        const responseData = rows.map((r) => ({
          teacher: { id: r.teacher_id, full_name: r.teacher_name, nuptk: r.nuptk },
          subject: { id: r.subject_id, code: r.subject_code, name: r.subject_name },
          academic_year: { id: r.academic_year_id, name: r.academic_year_name },
          level: r.class_level,
          classes: (r.classes || []).map((c: any) => ({ id: c.assignment_id, classId: c.class_id, className: c.class_name, majorName: c.major_name }))
        }))

        return res.json({
          success: true,
          data: responseData,
          meta: {
            page: pageNum,
            limit: limitNum,
            total: groupsTotal,
            totalPages: Math.ceil(groupsTotal / limitNum)
          }
        })
      } catch (err) {
        // Log and fallback to default raw assignments response
        console.error('Grouped teacher_assignments failed:', err)
        try {
          const fs = require('fs')
          const path = require('path')
          const logPath = path.resolve(__dirname, '../../logs/teacher_assignments_errors.log')
          fs.appendFileSync(logPath, `${new Date().toISOString()} GROUPED_QUERY_ERROR ${(err as any).stack || err}\nQUERY ${JSON.stringify(req.query)}\n`)
        } catch (e) {
          console.warn('Failed to write teacher_assignments error log', e)
        }
        // continue to default behavior
      }
    }

    // Default behavior: return raw assignments with pagination
    const [assignments, total] = await Promise.all([
      prisma.teacher_assignments.findMany({
        where,
        skip,
        take: limitNum,
        include: {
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
              name: true,
              category: true
            }
          },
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
              _count: {
                select: {
                  students: true
                }
              }
            }
          },
          academic_year: {
            select: {
              id: true,
              name: true,
              is_active: true
            }
          }
        },
        orderBy: {
          created_at: 'desc'
        }
      }),
      prisma.teacher_assignments.count({ where })
    ])

    return res.json({
      success: true,
      data: assignments,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
});

export const getTeacherAssignmentById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    const assignment = await prisma.teacher_assignments.findUnique({
      where: { id },
      include: {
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
            name: true,
            category: true
          }
        },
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
        },
        academic_year: {
          select: {
            id: true,
            name: true,
            is_active: true
          }
        }
      }
    });

    if (!assignment) {
      throw ApiError.notFound('Teacher assignment not found');
    }

    res.json({
      success: true,
      data: assignment
    });
  } catch (error) {
    next(error);
  }
};

export const createTeacherAssignment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { teacher_id, subject_id, class_id, academic_year_id, kkm = 75 } = req.body;

    // Validate required fields
    if (!teacher_id || !subject_id || !class_id || !academic_year_id) {
      throw ApiError.badRequest('All fields are required');
    }

    // Validate KKM
    if (kkm < 0 || kkm > 100) {
      throw ApiError.badRequest('KKM must be between 0 and 100');
    }

    // Check if teacher exists and is a teacher
    const teacher = await prisma.users.findUnique({
      where: { id: teacher_id }
    });

    if (!teacher || teacher.role !== 'TEACHER') {
      throw ApiError.badRequest('Invalid teacher');
    }

    // Check if subject exists
    const subject = await prisma.subjects.findUnique({
      where: { id: subject_id }
    });

    if (!subject) {
      throw ApiError.badRequest('Invalid subject');
    }

    // Check if class exists
    const classData = await prisma.classes.findUnique({
      where: { id: class_id }
    });

    if (!classData) {
      throw ApiError.badRequest('Invalid class');
    }

    // Check if academic year exists
    const academicYear = await prisma.academic_years.findUnique({
      where: { id: academic_year_id }
    });

    if (!academicYear) {
      throw ApiError.badRequest('Invalid academic year');
    }

    // Check if assignment already exists
    const existingAssignment = await prisma.teacher_assignments.findFirst({
      where: {
        teacher_id,
        subject_id,
        class_id,
        academic_year_id
      }
    });

    if (existingAssignment) {
      throw ApiError.badRequest('This assignment already exists');
    }

    const assignment = await prisma.teacher_assignments.create({
      data: {
        teacher_id,
        subject_id,
        class_id,
        academic_year_id,
        kkm
      },
      include: {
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
            name: true,
            category: true
          }
        },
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
        },
        academic_year: {
          select: {
            id: true,
            name: true,
            is_active: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Teacher assignment created successfully',
      data: assignment
    });
  } catch (error) {
    next(error);
  }
};

export const updateTeacherAssignment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { teacher_id, subject_id, class_id, academic_year_id, kkm } = req.body;

    const existingAssignment = await prisma.teacher_assignments.findUnique({
      where: { id }
    });

    if (!existingAssignment) {
      throw ApiError.notFound('Teacher assignment not found');
    }

    // Validate KKM if provided
    if (kkm !== undefined && (kkm < 0 || kkm > 100)) {
      throw ApiError.badRequest('KKM must be between 0 and 100');
    }

    // Check for duplicate
    const duplicate = await prisma.teacher_assignments.findFirst({
      where: {
        teacher_id,
        subject_id,
        class_id,
        academic_year_id,
        NOT: { id }
      }
    });

    if (duplicate) {
      throw ApiError.badRequest('This assignment already exists');
    }

    const assignment = await prisma.teacher_assignments.update({
      where: { id },
      data: {
        teacher_id,
        subject_id,
        class_id,
        academic_year_id,
        ...(kkm !== undefined && { kkm })
      },
      include: {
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
            name: true,
            category: true
          }
        },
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
        },
        academic_year: {
          select: {
            id: true,
            name: true,
            is_active: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Teacher assignment updated successfully',
      data: assignment
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTeacherAssignment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    const assignment = await prisma.teacher_assignments.findUnique({
      where: { id }
    });

    if (!assignment) {
      throw ApiError.notFound('Teacher assignment not found');
    }

    await prisma.teacher_assignments.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Teacher assignment deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
