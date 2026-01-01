import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/ApiError';

const prisma = new PrismaClient();

/**
 * Get attendances with filters
 * Query params: page, limit, class_id, subject_id, date, student_id
 */
export const getAttendances = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { 
      page = '1', 
      limit = '10',
      class_id,
      subject_id,
      date,
      student_id
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};

    // Filter by class
    if (class_id) {
      where.class_id = class_id as string;
    }

    // Filter by subject
    if (subject_id) {
      where.subject_id = subject_id as string;
    }

    // Filter by date
    if (date) {
      const targetDate = new Date(date as string);
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
      
      where.date = {
        gte: startOfDay,
        lte: endOfDay
      };
    }

    // Filter by student
    if (student_id) {
      where.student_id = student_id as string;
    }

    const [attendances, total] = await Promise.all([
      prisma.attendances.findMany({
        where,
        skip,
        take: limitNum,
        include: {
          student: {
            select: {
              id: true,
              full_name: true,
              nis: true,
              nisn: true
            }
          },
          class: {
            select: {
              id: true,
              name: true,
              level: true
            }
          },
          subject: {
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
        },
        orderBy: {
          date: 'desc'
        }
      }),
      prisma.attendances.count({ where })
    ]);

    res.json({
      success: true,
      data: attendances,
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
};

/**
 * Bulk create/update attendances for a class
 * Body: { class_id, subject_id, date, attendances: [{ student_id, status, notes }] }
 */
export const bulkUpsertAttendances = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { class_id, subject_id, date, attendances } = req.body;

    // Validate required fields
    if (!class_id || !subject_id || !date || !attendances || !Array.isArray(attendances)) {
      throw ApiError.badRequest('class_id, subject_id, date, and attendances array are required');
    }

    // Validate date
    const attendanceDate = new Date(date);
    if (isNaN(attendanceDate.getTime())) {
      throw ApiError.badRequest('Invalid date format');
    }

    // Get active academic year
    const activeAcademicYear = await prisma.academic_years.findFirst({
      where: { is_active: true }
    });

    if (!activeAcademicYear) {
      throw ApiError.badRequest('No active academic year found');
    }

    // Verify class exists
    const classData = await prisma.classes.findUnique({
      where: { id: class_id }
    });

    if (!classData) {
      throw ApiError.notFound('Class not found');
    }

    // Verify subject exists
    const subject = await prisma.subjects.findUnique({
      where: { id: subject_id }
    });

    if (!subject) {
      throw ApiError.notFound('Subject not found');
    }

    // Process each attendance record
    const results = [];
    for (const attendance of attendances) {
      const { student_id, status, notes } = attendance;

      if (!student_id || !status) {
        continue; // Skip invalid records
      }

      // Verify student exists and is in the class
      const student = await prisma.users.findFirst({
        where: {
          id: student_id,
          class_id: class_id,
          role: 'STUDENT'
        }
      });

      if (!student) {
        continue; // Skip if student not found or not in class
      }

      // Upsert attendance
      const result = await prisma.attendances.upsert({
        where: {
          student_id_class_id_subject_id_date: {
            student_id,
            class_id,
            subject_id,
            date: attendanceDate
          }
        },
        update: {
          status,
          notes: notes || null
        },
        create: {
          student_id,
          class_id,
          subject_id,
          academic_year_id: activeAcademicYear.id,
          date: attendanceDate,
          status,
          notes: notes || null
        },
        include: {
          student: {
            select: {
              id: true,
              full_name: true,
              nis: true
            }
          }
        }
      });

      results.push(result);
    }

    res.json({
      success: true,
      message: `Successfully saved ${results.length} attendance records`,
      data: results
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get attendance summary/recap
 * Query params: class_id, subject_id, start_date, end_date
 */
export const getAttendanceRecap = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { class_id, subject_id, start_date, end_date } = req.query;

    if (!class_id || !subject_id) {
      throw ApiError.badRequest('class_id and subject_id are required');
    }

    const where: any = {
      class_id: class_id as string,
      subject_id: subject_id as string
    };

    // Date range filter
    if (start_date && end_date) {
      where.date = {
        gte: new Date(start_date as string),
        lte: new Date(end_date as string)
      };
    }

    // Get all attendances
    const attendances = await prisma.attendances.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            full_name: true,
            nis: true,
            nisn: true
          }
        }
      },
      orderBy: [
        { student: { full_name: 'asc' } },
        { date: 'asc' }
      ]
    });

    // Group by student and calculate summary
    const studentMap = new Map();

    attendances.forEach(attendance => {
      const studentId = attendance.student_id;
      
      if (!studentMap.has(studentId)) {
        studentMap.set(studentId, {
          student: attendance.student,
          hadir: 0,
          sakit: 0,
          izin: 0,
          alpha: 0,
          total: 0,
          percentage: 0
        });
      }

      const summary = studentMap.get(studentId);
      summary.total++;

      switch (attendance.status) {
        case 'HADIR':
          summary.hadir++;
          break;
        case 'SAKIT':
          summary.sakit++;
          break;
        case 'IZIN':
          summary.izin++;
          break;
        case 'ALPHA':
          summary.alpha++;
          break;
      }

      // Calculate attendance percentage
      summary.percentage = summary.total > 0 
        ? Math.round((summary.hadir / summary.total) * 100) 
        : 0;
    });

    const recap = Array.from(studentMap.values());

    res.json({
      success: true,
      data: recap,
      meta: {
        total_students: recap.length,
        date_range: {
          start: start_date || null,
          end: end_date || null
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete attendance record
 */
export const deleteAttendance = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    const attendance = await prisma.attendances.findUnique({
      where: { id }
    });

    if (!attendance) {
      throw ApiError.notFound('Attendance record not found');
    }

    await prisma.attendances.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Attendance record deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
