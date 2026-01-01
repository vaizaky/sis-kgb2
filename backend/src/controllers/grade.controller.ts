import { Request, Response } from 'express'
import { PrismaClient, Semester, Predikat } from '@prisma/client'
import { ApiResponseHelper } from '../utils/ApiResponse'
import { ApiError } from '../utils/ApiError'

const prisma = new PrismaClient()

// ============================================
// GRADE COMPONENTS
// ============================================

export const getGradeComponents = async (req: Request, res: Response) => {
  const t0 = Date.now()
  try {
    const components = await prisma.grade_components.findMany({
      where: { is_active: true },
      orderBy: { component: 'asc' }
    })

    const elapsed = Date.now() - t0
    console.log(`getGradeComponents executed in ${elapsed}ms`)

    return ApiResponseHelper.success(res, components, 'Grade components retrieved successfully')
  } catch (error) {
    console.error('Get grade components error:', error)
    throw new ApiError(500, 'Failed to retrieve grade components')
  }
}

// ============================================
// STUDENT GRADES (Input Nilai per Komponen)
// ============================================

export const getStudentGrades = async (req: Request, res: Response) => {
  try {
    const { 
      student_id, 
      subject_id, 
      academic_year_id, 
      semester,
      class_id 
    } = req.query

    const where: any = {}
    
    if (student_id) where.student_id = student_id as string
    if (subject_id) where.subject_id = subject_id as string
    if (academic_year_id) where.academic_year_id = academic_year_id as string
    if (semester) where.semester = semester as Semester

    // If class_id is provided, filter by students in that class
    if (class_id) {
      const students = await prisma.users.findMany({
        where: { class_id: class_id as string },
        select: { id: true }
      })
      where.student_id = { in: students.map(s => s.id) }
    }

    const grades = await prisma.student_grades.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            full_name: true,
            nisn: true,
            nis: true
          }
        },
        subject: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        grade_component: {
          select: {
            id: true,
            name: true,
            component: true,
            weight: true
          }
        },
        academic_year: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { student: { full_name: 'asc' } },
        { grade_component: { component: 'asc' } }
      ]
    })

    return ApiResponseHelper.success(res, grades, 'Student grades retrieved successfully')
  } catch (error) {
    console.error('Get student grades error:', error)
    throw new ApiError(500, 'Failed to retrieve student grades')
  }
}

export const createOrUpdateStudentGrade = async (req: Request, res: Response) => {
  try {
    const {
      student_id,
      subject_id,
      academic_year_id,
      grade_component_id,
      semester,
      score
    } = req.body

    // Validate required fields
    if (!student_id || !subject_id || !academic_year_id || !grade_component_id || !semester || score === undefined) {
      throw new ApiError(400, 'All fields are required')
    }

    // Validate score range
    if (score < 0 || score > 100) {
      throw new ApiError(400, 'Score must be between 0 and 100')
    }

    // Check if grade already exists
    const existingGrade = await prisma.student_grades.findUnique({
      where: {
        student_id_subject_id_academic_year_id_grade_component_id_semester: {
          student_id,
          subject_id,
          academic_year_id,
          grade_component_id,
          semester
        }
      }
    })

    let grade
    if (existingGrade) {
      // Update existing grade
      grade = await prisma.student_grades.update({
        where: { id: existingGrade.id },
        data: { score: parseFloat(score) },
        include: {
          student: {
            select: {
              id: true,
              full_name: true,
              nisn: true
            }
          },
          subject: {
            select: {
              id: true,
              code: true,
              name: true
            }
          },
          grade_component: true
        }
      })
    } else {
      // Create new grade
      grade = await prisma.student_grades.create({
        data: {
          student_id,
          subject_id,
          academic_year_id,
          grade_component_id,
          semester,
          score: parseFloat(score)
        },
        include: {
          student: {
            select: {
              id: true,
              full_name: true,
              nisn: true
            }
          },
          subject: {
            select: {
              id: true,
              code: true,
              name: true
            }
          },
          grade_component: true
        }
      })
    }

    return ApiResponseHelper.success(res, grade, 'Student grade saved successfully')
  } catch (error) {
    console.error('Create/Update student grade error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to save student grade')
  }
}

export const bulkCreateOrUpdateStudentGrades = async (req: Request, res: Response) => {
  try {
    const { grades } = req.body

    if (!Array.isArray(grades) || grades.length === 0) {
      throw new ApiError(400, 'Grades array is required')
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[]
    }

    for (const gradeData of grades) {
      try {
        const {
          student_id,
          subject_id,
          academic_year_id,
          grade_component_id,
          semester,
          score
        } = gradeData

        // Validate score range
        if (score < 0 || score > 100) {
          results.failed++
          results.errors.push({
            student_id,
            error: 'Score must be between 0 and 100'
          })
          continue
        }

        // Check if grade already exists
        const existingGrade = await prisma.student_grades.findUnique({
          where: {
            student_id_subject_id_academic_year_id_grade_component_id_semester: {
              student_id,
              subject_id,
              academic_year_id,
              grade_component_id,
              semester
            }
          }
        })

        if (existingGrade) {
          await prisma.student_grades.update({
            where: { id: existingGrade.id },
            data: { score: parseFloat(score) }
          })
        } else {
          await prisma.student_grades.create({
            data: {
              student_id,
              subject_id,
              academic_year_id,
              grade_component_id,
              semester,
              score: parseFloat(score)
            }
          })
        }

        results.success++
      } catch (error) {
        results.failed++
        results.errors.push({
          student_id: gradeData.student_id,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return ApiResponseHelper.success(res, results, 'Bulk grade operation completed')
  } catch (error) {
    console.error('Bulk create/update student grades error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to save student grades')
  }
}

// ============================================
// REPORT GRADES (Nilai Raport)
// ============================================

// Calculate predikat based on score
const calculatePredikat = (score: number): Predikat => {
  if (score >= 90) return Predikat.A
  if (score >= 80) return Predikat.B
  if (score >= 70) return Predikat.C
  return Predikat.D
}

export const generateReportGrades = async (req: Request, res: Response) => {
  const t0 = Date.now()
  try {
    const {
      student_id,
      academic_year_id,
      semester
    } = req.body

    if (!student_id || !academic_year_id || !semester) {
      throw new ApiError(400, 'student_id, academic_year_id, and semester are required')
    }

    // Get all student grades for the semester
    const studentGrades = await prisma.student_grades.findMany({
      where: {
        student_id,
        academic_year_id,
        semester
      },
      include: {
        grade_component: true,
        subject: true
      }
    })

    if (studentGrades.length === 0) {
      throw new ApiError(404, 'No grades found for this student')
    }

    // Group grades by subject
    const gradesBySubject = studentGrades.reduce((acc, grade) => {
      if (!acc[grade.subject_id]) {
        acc[grade.subject_id] = {
          subject: grade.subject,
          grades: {}
        }
      }
      acc[grade.subject_id].grades[grade.grade_component.component] = grade.score
      return acc
    }, {} as any)

    // Calculate final scores and create/update report grades
    const reportGrades = []

    // Get grade components once to avoid repeated DB calls inside the loop
    const components = await prisma.grade_components.findMany({
      where: { is_active: true }
    })

    for (const [subjectId, data] of Object.entries(gradesBySubject) as any) {
      const { subject, grades } = data

      // Calculate weighted final score
      let finalScore = 0
      let totalWeight = 0

      for (const component of components) {
        if (grades[component.component] !== undefined) {
          finalScore += grades[component.component] * (component.weight / 100)
          totalWeight += component.weight
        }
      }

      // Normalize if total weight is not 100
      if (totalWeight > 0 && totalWeight !== 100) {
        finalScore = (finalScore / totalWeight) * 100
      }

      const predikat = calculatePredikat(finalScore)

      // Check if report grade already exists
      const existingReportGrade = await prisma.report_grades.findUnique({
        where: {
          student_id_subject_id_academic_year_id_semester: {
            student_id,
            subject_id: subjectId,
            academic_year_id,
            semester
          }
        }
      })

      let reportGrade
      if (existingReportGrade) {
        reportGrade = await prisma.report_grades.update({
          where: { id: existingReportGrade.id },
          data: {
            formatif_score: grades.FORMATIF || null,
            sbts_score: grades.SBTS || null,
            sas_score: grades.SAS || null,
            final_score: finalScore,
            predikat
          },
          include: {
            subject: true
          }
        })
      } else {
        reportGrade = await prisma.report_grades.create({
          data: {
            student_id,
            subject_id: subjectId,
            academic_year_id,
            semester,
            formatif_score: grades.FORMATIF || null,
            sbts_score: grades.SBTS || null,
            sas_score: grades.SAS || null,
            final_score: finalScore,
            predikat
          },
          include: {
            subject: true
          }
        })
      }

      reportGrades.push(reportGrade)
    }

    const elapsed = Date.now() - t0
    console.log(`generateReportGrades executed in ${elapsed}ms for student_id=${req.body.student_id}`)

    return ApiResponseHelper.success(res, reportGrades, 'Report grades generated successfully')
  } catch (error) {
    console.error('Generate report grades error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to generate report grades')
  }
}

export const getReportGrades = async (req: Request, res: Response) => {
  try {
    const {
      student_id,
      academic_year_id,
      semester,
      class_id
    } = req.query

    const where: any = {}
    
    if (student_id) where.student_id = student_id as string
    if (academic_year_id) where.academic_year_id = academic_year_id as string
    if (semester) where.semester = semester as Semester

    // If class_id is provided, filter by students in that class
    if (class_id) {
      const students = await prisma.users.findMany({
        where: { class_id: class_id as string },
        select: { id: true }
      })
      where.student_id = { in: students.map(s => s.id) }
    }

    const reportGrades = await prisma.report_grades.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            full_name: true,
            nisn: true,
            nis: true,
            class: {
              select: {
                id: true,
                name: true,
                major: {
                  select: {
                    name: true
                  }
                }
              }
            }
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
        academic_year: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { student: { full_name: 'asc' } },
        { subject: { name: 'asc' } }
      ]
    })

    return ApiResponseHelper.success(res, reportGrades, 'Report grades retrieved successfully')
  } catch (error) {
    console.error('Get report grades error:', error)
    throw new ApiError(500, 'Failed to retrieve report grades')
  }
}

export const updateReportGrade = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const {
      formatif_score,
      sbts_score,
      sas_score,
      competency_desc
    } = req.body

    // Get existing report grade
    const existingGrade = await prisma.report_grades.findUnique({
      where: { id }
    })

    if (!existingGrade) {
      throw new ApiError(404, 'Report grade not found')
    }

    // Calculate new final score if component scores are provided
    let finalScore = existingGrade.final_score
    let predikat = existingGrade.predikat

    if (formatif_score !== undefined || sbts_score !== undefined || sas_score !== undefined) {
      const components = await prisma.grade_components.findMany({
        where: { is_active: true }
      })

      const scores = {
        FORMATIF: formatif_score !== undefined ? formatif_score : existingGrade.formatif_score,
        SBTS: sbts_score !== undefined ? sbts_score : existingGrade.sbts_score,
        SAS: sas_score !== undefined ? sas_score : existingGrade.sas_score
      }

      finalScore = 0
      let totalWeight = 0

      for (const component of components) {
        const score = scores[component.component as keyof typeof scores]
        if (score !== null && score !== undefined) {
          finalScore += score * (component.weight / 100)
          totalWeight += component.weight
        }
      }

      if (totalWeight > 0 && totalWeight !== 100) {
        finalScore = (finalScore / totalWeight) * 100
      }

      predikat = calculatePredikat(finalScore)
    }

    const reportGrade = await prisma.report_grades.update({
      where: { id },
      data: {
        formatif_score: formatif_score !== undefined ? formatif_score : undefined,
        sbts_score: sbts_score !== undefined ? sbts_score : undefined,
        sas_score: sas_score !== undefined ? sas_score : undefined,
        final_score: finalScore,
        predikat,
        competency_desc: competency_desc !== undefined ? competency_desc : undefined
      },
      include: {
        student: {
          select: {
            id: true,
            full_name: true,
            nisn: true
          }
        },
        subject: {
          select: {
            id: true,
            code: true,
            name: true
          }
        }
      }
    })

    return ApiResponseHelper.success(res, reportGrade, 'Report grade updated successfully')
  } catch (error) {
    console.error('Update report grade error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to update report grade')
  }
}

// ============================================
// REPORT CARD (Full Report)
// ============================================

export const getStudentReportCard = async (req: Request, res: Response) => {
  try {
    const { student_id, academic_year_id, semester } = req.query

    if (!student_id || !academic_year_id || !semester) {
      throw new ApiError(400, 'student_id, academic_year_id, and semester are required')
    }

    // Get student info
    const student = await prisma.users.findUnique({
      where: { id: student_id as string },
      include: {
        class: {
          include: {
            major: true,
            academic_year: true
          }
        }
      }
    })

    if (!student) {
      throw new ApiError(404, 'Student not found')
    }

    // Get report grades
    const reportGrades = await prisma.report_grades.findMany({
      where: {
        student_id: student_id as string,
        academic_year_id: academic_year_id as string,
        semester: semester as Semester
      },
      include: {
        subject: true
      },
      orderBy: {
        subject: { name: 'asc' }
      }
    })

    // Get report notes
    const reportNotes = await prisma.report_notes.findUnique({
      where: {
        student_id_academic_year_id_semester: {
          student_id: student_id as string,
          academic_year_id: academic_year_id as string,
          semester: semester as Semester
        }
      }
    })

    // Get attendance summary
    const attendances = await prisma.attendances.findMany({
      where: {
        student_id: student_id as string,
        academic_year_id: academic_year_id as string
      }
    })

    const attendanceSummary = {
      hadir: attendances.filter(a => a.status === 'HADIR').length,
      sakit: attendances.filter(a => a.status === 'SAKIT').length,
      izin: attendances.filter(a => a.status === 'IZIN').length,
      alpha: attendances.filter(a => a.status === 'ALPHA').length
    }

    // Calculate average
    const average = reportGrades.length > 0
      ? reportGrades.reduce((sum, grade) => sum + grade.final_score, 0) / reportGrades.length
      : 0

    const reportCard = {
      student: {
        id: student.id,
        full_name: student.full_name,
        nisn: student.nisn,
        nis: student.nis,
        class: student.class
      },
      academic_year: student.class?.academic_year,
      semester,
      grades: reportGrades,
      average: Math.round(average * 100) / 100,
      attendance: attendanceSummary,
      notes: reportNotes
    }

    return ApiResponseHelper.success(res, reportCard, 'Report card retrieved successfully')
  } catch (error) {
    console.error('Get student report card error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve report card')
  }
}
