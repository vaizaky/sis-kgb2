import { Request, Response } from 'express'
import { PrismaClient, Semester, ExamType, GradeComponent } from '@prisma/client'
import { ApiResponseHelper } from '../utils/ApiResponse'
import { ApiError } from '../utils/ApiError'

const prisma = new PrismaClient()

// ============================================
// EXAM TO GRADE INTEGRATION
// ============================================

/**
 * Integrate exam scores to student_grades
 * This is the KEY function that connects exam system with grading system
 */
export const integrateExamToGrades = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params

    // Get exam with full details
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        class: {
          include: {
            academic_year: true
          }
        },
        subject: true,
        exam_scores: {
          include: {
            student: true
          }
        }
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    if (exam.exam_scores.length === 0) {
      throw new ApiError(400, 'No exam scores available to integrate')
    }

    // Map exam type to grade component
    const componentMap: Record<ExamType, GradeComponent> = {
      'QUIZ': GradeComponent.FORMATIF,
      'SBTS': GradeComponent.SBTS,
      'SAS': GradeComponent.SAS
    }

    const componentType = componentMap[exam.type]

    // Get grade component
    const gradeComponent = await prisma.grade_components.findUnique({
      where: { component: componentType }
    })

    if (!gradeComponent) {
      throw new ApiError(404, `Grade component ${componentType} not found`)
    }

    // Determine semester based on current date
    const currentDate = new Date()
    const semester: Semester = currentDate >= exam.class.academic_year.semester2_start 
      ? Semester.GENAP 
      : Semester.GANJIL

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[],
      integrated_students: [] as any[]
    }

    // For QUIZ (Formatif), we need to calculate average of all quizzes
    if (exam.type === ExamType.QUIZ) {
      // Get all quiz exams for this class and subject
      const allQuizzes = await prisma.exams.findMany({
        where: {
          type: ExamType.QUIZ,
          subject_id: exam.subject_id,
          class_id: exam.class_id,
          is_published: true
        },
        include: {
          exam_scores: true
        }
      })

      // Group scores by student
      const studentQuizScores: Record<string, number[]> = {}

      for (const quiz of allQuizzes) {
        for (const score of quiz.exam_scores) {
          if (!studentQuizScores[score.student_id]) {
            studentQuizScores[score.student_id] = []
          }
          studentQuizScores[score.student_id].push(score.percentage)
        }
      }

      // Calculate average and update student_grades for each student
      for (const [student_id, scores] of Object.entries(studentQuizScores)) {
        try {
          const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length

          await prisma.student_grades.upsert({
            where: {
              student_id_subject_id_academic_year_id_grade_component_id_semester: {
                student_id,
                subject_id: exam.subject_id,
                academic_year_id: exam.class.academic_year.id,
                grade_component_id: gradeComponent.id,
                semester
              }
            },
            create: {
              student_id,
              subject_id: exam.subject_id,
              academic_year_id: exam.class.academic_year.id,
              grade_component_id: gradeComponent.id,
              semester,
              score: averageScore
            },
            update: {
              score: averageScore
            }
          })

          const student = exam.exam_scores.find(s => s.student_id === student_id)?.student
          results.integrated_students.push({
            student_id,
            student_name: student?.full_name || 'Unknown',
            quiz_count: scores.length,
            average_score: Math.round(averageScore * 100) / 100
          })
          results.success++
        } catch (error) {
          results.failed++
          results.errors.push({
            student_id,
            error: error instanceof Error ? error.message : 'Unknown error'
          })
        }
      }
    } else {
      // For SBTS and SAS, directly use the exam score
      for (const examScore of exam.exam_scores) {
        try {
          await prisma.student_grades.upsert({
            where: {
              student_id_subject_id_academic_year_id_grade_component_id_semester: {
                student_id: examScore.student_id,
                subject_id: exam.subject_id,
                academic_year_id: exam.class.academic_year.id,
                grade_component_id: gradeComponent.id,
                semester
              }
            },
            create: {
              student_id: examScore.student_id,
              subject_id: exam.subject_id,
              academic_year_id: exam.class.academic_year.id,
              grade_component_id: gradeComponent.id,
              semester,
              score: examScore.percentage
            },
            update: {
              score: examScore.percentage
            }
          })

          results.integrated_students.push({
            student_id: examScore.student_id,
            student_name: examScore.student.full_name,
            score: examScore.percentage
          })
          results.success++
        } catch (error) {
          results.failed++
          results.errors.push({
            student_id: examScore.student_id,
            error: error instanceof Error ? error.message : 'Unknown error'
          })
        }
      }
    }

    // After integrating to student_grades, trigger report grade generation
    // Get unique student IDs
    const studentIds = [...new Set(results.integrated_students.map(s => s.student_id))]

    for (const student_id of studentIds) {
      try {
        await generateReportGradesForStudent(
          student_id,
          exam.subject_id,
          exam.class.academic_year.id,
          semester
        )
      } catch (error) {
        console.error(`Failed to generate report grades for student ${student_id}:`, error)
        // Don't fail the whole operation if report generation fails
      }
    }

    return ApiResponseHelper.success(res, {
      exam: {
        id: exam.id,
        title: exam.title,
        type: exam.type,
        subject: exam.subject.name
      },
      grade_component: {
        id: gradeComponent.id,
        name: gradeComponent.name,
        component: gradeComponent.component
      },
      semester,
      results
    }, 'Exam scores integrated to student grades successfully')
  } catch (error) {
    console.error('Integrate exam to grades error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to integrate exam scores to grades')
  }
}

/**
 * Generate report grades for a student
 * Helper function to calculate final grades
 */
async function generateReportGradesForStudent(
  student_id: string,
  subject_id: string,
  academic_year_id: string,
  semester: Semester
) {
  // Get all student grades for this subject and semester
  const studentGrades = await prisma.student_grades.findMany({
    where: {
      student_id,
      subject_id,
      academic_year_id,
      semester
    },
    include: {
      grade_component: true
    }
  })

  if (studentGrades.length === 0) {
    return // No grades to process
  }

  // Calculate weighted final score
  let finalScore = 0
  let totalWeight = 0

  const gradesByComponent: any = {}

  for (const grade of studentGrades) {
    gradesByComponent[grade.grade_component.component] = grade.score
    finalScore += grade.score * (grade.grade_component.weight / 100)
    totalWeight += grade.grade_component.weight
  }

  // Normalize if total weight is not 100
  if (totalWeight > 0 && totalWeight !== 100) {
    finalScore = (finalScore / totalWeight) * 100
  }

  // Calculate predikat
  const predikat = calculatePredikat(finalScore)

  // Create or update report grade
  await prisma.report_grades.upsert({
    where: {
      student_id_subject_id_academic_year_id_semester: {
        student_id,
        subject_id,
        academic_year_id,
        semester
      }
    },
    create: {
      student_id,
      subject_id,
      academic_year_id,
      semester,
      formatif_score: gradesByComponent.FORMATIF || null,
      sbts_score: gradesByComponent.SBTS || null,
      sas_score: gradesByComponent.SAS || null,
      final_score: finalScore,
      predikat
    },
    update: {
      formatif_score: gradesByComponent.FORMATIF || null,
      sbts_score: gradesByComponent.SBTS || null,
      sas_score: gradesByComponent.SAS || null,
      final_score: finalScore,
      predikat
    }
  })
}

/**
 * Calculate predikat based on score
 */
function calculatePredikat(score: number): 'A' | 'B' | 'C' | 'D' {
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  return 'D'
}

/**
 * Get integration status for an exam
 */
export const getExamIntegrationStatus = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params

    // Get exam with scores
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        class: {
          include: {
            academic_year: true
          }
        },
        subject: true,
        exam_scores: {
          include: {
            student: {
              select: {
                id: true,
                full_name: true
              }
            }
          }
        }
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Map exam type to grade component
    const componentMap: Record<ExamType, GradeComponent> = {
      'QUIZ': GradeComponent.FORMATIF,
      'SBTS': GradeComponent.SBTS,
      'SAS': GradeComponent.SAS
    }

    const componentType = componentMap[exam.type]

    // Get grade component
    const gradeComponent = await prisma.grade_components.findUnique({
      where: { component: componentType }
    })

    // Determine semester
    const currentDate = new Date()
    const semester: Semester = currentDate >= exam.class.academic_year.semester2_start 
      ? Semester.GENAP 
      : Semester.GANJIL

    // Check which students have been integrated
    const integratedStudents = []
    const notIntegratedStudents = []

    for (const examScore of exam.exam_scores) {
      const studentGrade = await prisma.student_grades.findUnique({
        where: {
          student_id_subject_id_academic_year_id_grade_component_id_semester: {
            student_id: examScore.student_id,
            subject_id: exam.subject_id,
            academic_year_id: exam.class.academic_year.id,
            grade_component_id: gradeComponent!.id,
            semester
          }
        }
      })

      if (studentGrade) {
        integratedStudents.push({
          student: examScore.student,
          exam_score: examScore.percentage,
          grade_score: studentGrade.score,
          is_synced: Math.abs(examScore.percentage - studentGrade.score) < 0.01 // Allow small floating point difference
        })
      } else {
        notIntegratedStudents.push({
          student: examScore.student,
          exam_score: examScore.percentage
        })
      }
    }

    const status = {
      exam: {
        id: exam.id,
        title: exam.title,
        type: exam.type,
        subject: exam.subject
      },
      grade_component: gradeComponent,
      semester,
      total_scores: exam.exam_scores.length,
      integrated_count: integratedStudents.length,
      not_integrated_count: notIntegratedStudents.length,
      is_fully_integrated: notIntegratedStudents.length === 0,
      integrated_students: integratedStudents,
      not_integrated_students: notIntegratedStudents
    }

    return ApiResponseHelper.success(res, status, 'Integration status retrieved successfully')
  } catch (error) {
    console.error('Get exam integration status error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve integration status')
  }
}

/**
 * Bulk integrate multiple exams
 */
export const bulkIntegrateExams = async (req: Request, res: Response) => {
  try {
    const { exam_ids } = req.body

    if (!Array.isArray(exam_ids) || exam_ids.length === 0) {
      throw new ApiError(400, 'exam_ids array is required')
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[]
    }

    for (const exam_id of exam_ids) {
      try {
        // Call the integration function for each exam
        // We'll reuse the logic but not send response
        const exam = await prisma.exams.findUnique({
          where: { id: exam_id },
          include: {
            class: {
              include: {
                academic_year: true
              }
            },
            subject: true,
            exam_scores: {
              include: {
                student: true
              }
            }
          }
        })

        if (!exam) {
          results.failed++
          results.errors.push({
            exam_id,
            error: 'Exam not found'
          })
          continue
        }

        if (exam.exam_scores.length === 0) {
          results.failed++
          results.errors.push({
            exam_id,
            error: 'No exam scores available'
          })
          continue
        }

        // Perform integration (simplified version)
        const componentMap: Record<ExamType, GradeComponent> = {
          'QUIZ': GradeComponent.FORMATIF,
          'SBTS': GradeComponent.SBTS,
          'SAS': GradeComponent.SAS
        }

        const componentType = componentMap[exam.type]
        const gradeComponent = await prisma.grade_components.findUnique({
          where: { component: componentType }
        })

        if (!gradeComponent) {
          results.failed++
          results.errors.push({
            exam_id,
            error: `Grade component ${componentType} not found`
          })
          continue
        }

        const currentDate = new Date()
        const semester: Semester = currentDate >= exam.class.academic_year.semester2_start 
          ? Semester.GENAP 
          : Semester.GANJIL

        // Integrate scores
        for (const examScore of exam.exam_scores) {
          await prisma.student_grades.upsert({
            where: {
              student_id_subject_id_academic_year_id_grade_component_id_semester: {
                student_id: examScore.student_id,
                subject_id: exam.subject_id,
                academic_year_id: exam.class.academic_year.id,
                grade_component_id: gradeComponent.id,
                semester
              }
            },
            create: {
              student_id: examScore.student_id,
              subject_id: exam.subject_id,
              academic_year_id: exam.class.academic_year.id,
              grade_component_id: gradeComponent.id,
              semester,
              score: examScore.percentage
            },
            update: {
              score: examScore.percentage
            }
          })

          // Generate report grades
          await generateReportGradesForStudent(
            examScore.student_id,
            exam.subject_id,
            exam.class.academic_year.id,
            semester
          )
        }

        results.success++
      } catch (error) {
        results.failed++
        results.errors.push({
          exam_id,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return ApiResponseHelper.success(res, results, 'Bulk integration completed')
  } catch (error) {
    console.error('Bulk integrate exams error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to bulk integrate exams')
  }
}
