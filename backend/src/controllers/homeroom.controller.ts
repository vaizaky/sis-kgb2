import { Response } from 'express'
import { AuthRequest } from '../types'
import { asyncHandler } from '../middlewares/asyncHandler'
import { ApiError } from '../utils/ApiError'
import { ApiResponseHelper } from '../utils/ApiResponse'
import prisma from '../config/database'

/**
 * GET /api/homeroom/exam-permissions?class_id=&exam_type=
 * Returns list of students in class with their exam permission for active academic year
 */
export const getExamPermissions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { class_id, exam_type, academic_year_id, semester } = req.query

  if (!class_id) throw ApiError.badRequest('class_id is required')
  if (!exam_type) throw ApiError.badRequest('exam_type is required')

  // validate semester (optional; default to GANJIL)
  const sem = (semester as string) || 'GANJIL'
  if (!['GANJIL', 'GENAP'].includes(sem)) throw ApiError.badRequest('Invalid semester value')

  // determine academic year (use provided id or fallback to active)
  let academicYear = null as any
  if (academic_year_id) {
    academicYear = await prisma.academic_years.findUnique({ where: { id: academic_year_id as string } })
    if (!academicYear) throw ApiError.notFound('Academic year not found')
  } else {
    academicYear = await prisma.academic_years.findFirst({ where: { is_active: true } })
    if (!academicYear) throw ApiError.notFound('Active academic year not found')
  }

  // fetch students in class
  const classData = await prisma.classes.findUnique({
    where: { id: class_id as string },
    include: {
      students: {
        select: {
          id: true,
          full_name: true,
          nis: true,
          nisn: true,
          is_active: true
        },
        orderBy: { full_name: 'asc' }
      }
    }
  })

  if (!classData) throw ApiError.notFound('Class not found')

  // load permissions for students for this exam type, academic year and semester
  const studentIds = classData.students.map(s => s.id)

  const perms = await prisma.exam_permissions.findMany({
    where: {
      student_id: { in: studentIds },
      exam_type: exam_type as any,
      academic_year_id: academicYear.id,
      semester: sem as any
    }
  })

  const permMap: Record<string, { allowed: boolean; reason?: string }> = {}
  perms.forEach(p => { permMap[p.student_id] = { allowed: p.allowed, reason: (p as any).reason } })

  const result = classData.students.map(s => ({
    student: s,
    allowed: permMap[s.id] !== undefined ? permMap[s.id].allowed : true,
    reason: permMap[s.id]?.reason
  }))

  // include academic year and semester info in response
  return ApiResponseHelper.success(res, { academic_year: { id: academicYear.id, name: academicYear.name }, semester: sem, data: result }, 'Exam permissions retrieved')
})

/**
 * POST /api/homeroom/exam-permissions
 * body: { permissions: { student_id: string, allowed: boolean, reason?: string }[], exam_type: string }
 * Sets permission (upsert) for given students in active academic year
 */
export const setExamPermissions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { permissions, exam_type, academic_year_id, semester } = req.body

  if (!permissions || !Array.isArray(permissions) || permissions.length === 0) {
    throw ApiError.badRequest('permissions array is required')
  }
  if (!exam_type) throw ApiError.badRequest('exam_type is required')

  // validate semester (optional; default to GANJIL)
  const sem = (semester as string) || 'GANJIL'
  if (!['GANJIL', 'GENAP'].includes(sem)) throw ApiError.badRequest('Invalid semester value')

  // determine academic year (param or active)
  let academicYear = null as any
  if (academic_year_id) {
    academicYear = await prisma.academic_years.findUnique({ where: { id: academic_year_id as string } })
    if (!academicYear) throw ApiError.notFound('Academic year not found')
  } else {
    academicYear = await prisma.academic_years.findFirst({ where: { is_active: true } })
    if (!academicYear) throw ApiError.notFound('Active academic year not found')
  }

  // Upsert permissions for each student with optional reason and semester
  const upserts = permissions.map((p: any) => {
    const { student_id, allowed, reason } = p
    return prisma.exam_permissions.upsert({
      where: {
        student_id_exam_type_academic_year_id_semester: {
          student_id,
          exam_type: exam_type as any,
          academic_year_id: academicYear.id,
          semester: sem as any
        }
      },
      update: { allowed, reason },
      create: {
        student_id,
        exam_type: exam_type as any,
        academic_year_id: academicYear.id,
        semester: sem as any,
        allowed,
        reason
      }
    })
  })

  await prisma.$transaction(upserts)

  return ApiResponseHelper.success(res, null, 'Exam permissions updated')
})
