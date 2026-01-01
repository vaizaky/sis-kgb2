import { Request, Response, NextFunction } from 'express'
import { PrismaClient } from '@prisma/client'
import { ApiError } from '../utils/ApiError'

const prisma = new PrismaClient()

// Get student count per class
export const getClassDistribution = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const classes = await prisma.classes.findMany({
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            students: true
          }
        }
      },
      orderBy: [{ level: 'asc' }, { name: 'asc' }]
    })

    const data = classes.map((c) => ({
      class_id: c.id,
      name: c.name,
      students: c._count?.students || 0
    }))

    res.json({ success: true, data })
  } catch (error) {
    next(error)
  }
}

// Get student count per major
export const getMajorDistribution = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const majors = await prisma.majors.findMany({
      select: {
        id: true,
        name: true
      },
      orderBy: { name: 'asc' }
    })

    const results = [] as Array<{ major_id: string; name: string; students: number }>

    for (const m of majors) {
      const students = await prisma.users.count({
        where: { role: 'STUDENT', class: { major_id: m.id } }
      })
      results.push({ major_id: m.id, name: m.name, students })
    }

    res.json({ success: true, data: results })
  } catch (error) {
    next(error)
  }
}

// Get top 5 teachers by number of assignments
export const getTopTeachersByAssignments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Group by teacher_id and count assignments per teacher
    // Note: orderBy on _count fields requires specifying a concrete field to count (teacher_id)
    const groups = await prisma.teacher_assignments.groupBy({
      by: ['teacher_id'],
      _count: {
        teacher_id: true
      },
      orderBy: {
        _count: {
          teacher_id: 'desc'
        }
      },
      take: 5
    })

    const data = [] as Array<{ teacher_id: string; full_name: string | null; nuptk: string | null; total: number }>

    for (const g of groups) {
      const teacher = await prisma.users.findUnique({
        where: { id: g.teacher_id },
        select: { id: true, full_name: true, nuptk: true }
      })
      const total = (g._count && (g._count as any).teacher_id) || 0
      data.push({ teacher_id: g.teacher_id, full_name: teacher?.full_name || null, nuptk: teacher?.nuptk || null, total })
    }

    res.json({ success: true, data })
  } catch (error) {
    next(error)
  }
}
