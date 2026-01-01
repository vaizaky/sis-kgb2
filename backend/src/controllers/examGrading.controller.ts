import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { ApiResponseHelper } from '../utils/ApiResponse'
import { ApiError } from '../utils/ApiError'
import { autoGradeExam, autoIntegrateExamScore } from './exam.controller'

const prisma = new PrismaClient()

// ============================================
// EXAM GRADING (GURU)
// ============================================

/**
 * Get all submissions for an exam (including child exams)
 */
export const getExamSubmissions = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params

    // Get exam
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        class: {
          select: {
            id: true,
            name: true
          }
        },
        subject: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        questions: {
          select: {
            id: true,
            question_type: true,
            points: true
          }
        },
        child_exams: {
          select: {
            id: true,
            class: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Get all related exam IDs (parent + children)
    const examIds = [exam.id, ...exam.child_exams.map(ce => ce.id)]

    // Get all submissions from all related exams
    // Note: `submitted_at` is non-nullable in the schema, so filtering by `not: null` is invalid.
    const allExamAnswers = await prisma.exam_answers.findMany({
      where: {
        exam_id: { in: examIds }
      },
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
                name: true
              }
            }
          }
        },
        exam: {
          select: {
            id: true,
            class: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    })

    // Get all scores from all related exams
    const allExamScores = await prisma.exam_scores.findMany({
      where: {
        exam_id: { in: examIds }
      },
      include: {
        student: {
          select: {
            id: true,
            full_name: true
          }
        }
      }
    })

    // Get all classes involved
    if (!exam.class) {
      throw new ApiError(500, 'Exam has no class assigned')
    }

    const classIds = [exam.class.id, ...exam.child_exams.map(ce => ce.class.id)]
    
    // Get all students from all classes
    const allStudents = await prisma.users.findMany({
      where: {
        class_id: { in: classIds },
        role: 'STUDENT',
        is_active: true
      },
      select: {
        id: true,
        full_name: true,
        nisn: true,
        nis: true,
        class: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { class: { name: 'asc' } },
        { full_name: 'asc' }
      ]
    })

    // Build submission data
    const submissions = allStudents.map(student => {
      const answer = allExamAnswers.find(a => a.student_id === student.id)
      const score = allExamScores.find(s => s.student_id === student.id)

      return {
        student: {
          id: student.id,
          full_name: student.full_name,
          nis: student.nis,
          nisn: student.nisn,
          class: student.class
        },
        exam_answer: answer ? {
          id: answer.id,
          submitted_at: answer.submitted_at
        } : null,
        exam_score: score ? {
          id: score.id,
          score: score.score,
          max_score: score.max_score,
          percentage: score.percentage
        } : null,
        has_submitted: !!answer && answer.submitted_at !== null
      }
    })

    // Calculate statistics
    const submittedCount = submissions.filter(s => s.has_submitted).length
    const scores = submissions
      .filter(s => s.exam_score !== null)
      .map(s => s.exam_score!.percentage)

    const stats = {
      total_students: allStudents.length,
      submitted_count: submittedCount,
      not_submitted_count: allStudents.length - submittedCount,
      average_score: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
      highest_score: scores.length > 0 ? Math.max(...scores) : 0,
      lowest_score: scores.length > 0 ? Math.min(...scores) : 0
    }

    return ApiResponseHelper.success(res, {
      exam: {
        id: exam.id,
        title: exam.title,
        type: exam.type,
        subject: exam.subject,
        // include class so frontend can safely render class name
        class: exam.class,
        question_count: exam.questions.length,
        total_points: exam.questions.reduce((sum, q) => sum + q.points, 0),
        has_child_exams: exam.child_exams.length > 0,
        child_exam_count: exam.child_exams.length
      },
      stats,
      submissions
    }, 'Exam submissions retrieved successfully')
  } catch (error) {
    console.error('Get exam submissions error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve exam submissions')
  }
}

/**
 * Get student submission detail
 */
export const getStudentSubmission = async (req: Request, res: Response) => {
  try {
    const { id: exam_id, student_id } = req.params

    // Get exam with questions
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        subject: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        questions: {
          orderBy: {
            order_number: 'asc'
          }
        }
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Get student info
    const student = await prisma.users.findUnique({
      where: { id: student_id },
      select: {
        id: true,
        full_name: true,
        nisn: true,
        nis: true
      }
    })

    if (!student) {
      throw new ApiError(404, 'Student not found')
    }

    // Get student's answers
    const examAnswer = await prisma.exam_answers.findUnique({
      where: {
        exam_id_student_id: {
          exam_id,
          student_id
        }
      }
    })

    if (!examAnswer) {
      throw new ApiError(404, 'Student has not submitted this exam')
    }

    // Get student's score
    const examScore = await prisma.exam_scores.findUnique({
      where: {
        exam_id_student_id: {
          exam_id,
          student_id
        }
      }
    })

    // Build questions with answers
    const questionsWithAnswers = exam.questions.map(question => {
      const answers = examAnswer.answers as any
      const studentAnswer = answers[question.id]
      let isCorrect = null

      // Determine if answer is correct (only for objective questions)
      if (question.question_type !== 'ESSAY') {
        if (question.question_type === 'MULTIPLE_CHOICE_COMPLEX') {
          if (Array.isArray(studentAnswer) && Array.isArray(question.correct_answer)) {
            const sortedStudent = [...studentAnswer].sort()
            const sortedCorrect = [...(question.correct_answer as any)].sort()
            isCorrect = JSON.stringify(sortedStudent) === JSON.stringify(sortedCorrect)
          } else {
            isCorrect = false
          }
        } else {
          isCorrect = studentAnswer === question.correct_answer
        }
      }

      return {
        id: question.id,
        section: question.section,
        question_text: question.question_text,
        question_type: question.question_type,
        option_a: question.option_a,
        option_b: question.option_b,
        option_c: question.option_c,
        option_d: question.option_d,
        option_e: question.option_e,
        correct_answer: question.correct_answer,
        student_answer: studentAnswer,
        is_correct: isCorrect,
        points: question.points,
        order_number: question.order_number
      }
    })

    return ApiResponseHelper.success(res, {
      exam: {
        id: exam.id,
        title: exam.title,
        type: exam.type,
        subject: exam.subject
      },
      student,
      submitted_at: examAnswer.submitted_at,
      score: examScore,
      questions: questionsWithAnswers
    }, 'Student submission retrieved successfully')
  } catch (error) {
    console.error('Get student submission error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve student submission')
  }
}

/**
 * Grade essay questions manually
 */
export const gradeEssayQuestions = async (req: Request, res: Response) => {
  try {
    const { id: exam_id, student_id } = req.params
    const { essay_scores } = req.body

    if (!essay_scores || typeof essay_scores !== 'object') {
      throw new ApiError(400, 'essay_scores object is required')
    }

    // Get exam with questions
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        questions: true
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Get student's answers
    const examAnswer = await prisma.exam_answers.findUnique({
      where: {
        exam_id_student_id: {
          exam_id,
          student_id
        }
      }
    })

    if (!examAnswer) {
      throw new ApiError(404, 'Student has not submitted this exam')
    }

    // Calculate total score
    let totalScore = 0
    let maxScore = 0

    for (const question of exam.questions) {
      maxScore += question.points

      if (question.question_type === 'ESSAY') {
        const essayScore = essay_scores[question.id]
        if (essayScore !== undefined) {
          if (essayScore < 0 || essayScore > question.points) {
            throw new ApiError(400, `Score for question ${question.id} must be between 0 and ${question.points}`)
          }
          totalScore += parseFloat(essayScore)
        }
      } else {
        const answers = examAnswer.answers as any
        const studentAnswer = answers[question.id]
        const correctAnswer = question.correct_answer

        if (question.question_type === 'MULTIPLE_CHOICE' || question.question_type === 'TRUE_FALSE') {
          if (studentAnswer === correctAnswer) {
            totalScore += question.points
          }
        } else if (question.question_type === 'MULTIPLE_CHOICE_COMPLEX') {
          if (Array.isArray(studentAnswer) && Array.isArray(correctAnswer)) {
            const sortedStudent = [...studentAnswer].sort()
            const sortedCorrect = [...correctAnswer].sort()
            
            if (JSON.stringify(sortedStudent) === JSON.stringify(sortedCorrect)) {
              totalScore += question.points
            }
          }
        }
      }
    }

    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0

    const examScore = await prisma.exam_scores.upsert({
      where: {
        exam_id_student_id: {
          exam_id,
          student_id
        }
      },
      create: {
        exam_id,
        student_id,
        score: totalScore,
        max_score: maxScore,
        percentage
      },
      update: {
        score: totalScore,
        max_score: maxScore,
        percentage
      }
    })

    // After grading manually, attempt auto-integration to student_grades
    try {
      await autoIntegrateExamScore(exam_id, student_id, exam)
    } catch (err) {
      console.error(`Auto-integration after manual grading failed for student ${student_id}:`, err)
      // don't fail the grading response
    }

    return ApiResponseHelper.success(res, examScore, 'Essay questions graded successfully')
  } catch (error) {
    console.error('Grade essay questions error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to grade essay questions')
  }
}

/**
 * Re-grade exam
 */
export const regradeExam = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params

    // Include submissions for child exams as well
    const examData = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: { child_exams: { select: { id: true } } }
    })

    if (!examData) {
      throw new ApiError(404, 'Exam not found')
    }

    const examIds = [examData.id, ...examData.child_exams.map(ce => ce.id)]

    const examAnswers = await prisma.exam_answers.findMany({
      where: { exam_id: { in: examIds } }
    })

    if (examAnswers.length === 0) {
      throw new ApiError(404, 'No submissions found for this exam')
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[]
    }

    for (const answer of examAnswers) {
      try {
        // grade and integrate per exam that has the answer
        await autoGradeExam(answer.exam_id, answer.student_id)
        try {
          await autoIntegrateExamScore(answer.exam_id, answer.student_id)
        } catch (err) {
          console.error(`Auto-integration during regrade failed for student ${answer.student_id} (exam ${answer.exam_id}):`, err)
        }
        results.success++
      } catch (error) {
        results.failed++
        results.errors.push({
          student_id: answer.student_id,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return ApiResponseHelper.success(res, results, 'Exam regraded successfully')
  } catch (error) {
    console.error('Regrade exam error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to regrade exam')
  }
}

/**
 * Get exam statistics
 */
export const getExamStatistics = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params

    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        class: true,
        subject: true,
        exam_scores: {
          include: {
            student: true
          },
          orderBy: {
            percentage: 'desc'
          }
        }
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    if (exam.exam_scores.length === 0) {
      return ApiResponseHelper.success(res, {
        exam,
        statistics: null,
        message: 'No scores available yet'
      }, 'Exam statistics retrieved successfully')
    }

    const scores = exam.exam_scores.map(s => s.percentage)
    const average = scores.reduce((a, b) => a + b, 0) / scores.length
    const highest = Math.max(...scores)
    const lowest = Math.min(...scores)

    const sortedScores = [...scores].sort((a, b) => a - b)
    const mid = Math.floor(sortedScores.length / 2)
    const median = sortedScores.length % 2 === 0
      ? (sortedScores[mid - 1] + sortedScores[mid]) / 2
      : sortedScores[mid]

    const variance = scores.reduce((sum, score) => sum + Math.pow(score - average, 2), 0) / scores.length
    const standardDeviation = Math.sqrt(variance)

    const kkm = 75
    const passed = scores.filter(s => s >= kkm).length
    const failed = scores.filter(s => s < kkm).length
    const passRate = (passed / scores.length) * 100

    const ranges = {
      '90-100': scores.filter(s => s >= 90).length,
      '80-89': scores.filter(s => s >= 80 && s < 90).length,
      '70-79': scores.filter(s => s >= 70 && s < 80).length,
      '60-69': scores.filter(s => s >= 60 && s < 70).length,
      '0-59': scores.filter(s => s < 60).length
    }

    const topStudents = exam.exam_scores.slice(0, 5)

    const statistics = {
      total_participants: exam.exam_scores.length,
      average: Math.round(average * 100) / 100,
      median: Math.round(median * 100) / 100,
      highest,
      lowest,
      standard_deviation: Math.round(standardDeviation * 100) / 100,
      kkm,
      passed,
      failed,
      pass_rate: Math.round(passRate * 100) / 100,
      score_ranges: ranges,
      top_students: topStudents
    }

    return ApiResponseHelper.success(res, {
      exam,
      statistics
    }, 'Exam statistics retrieved successfully')
  } catch (error) {
    console.error('Get exam statistics error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve exam statistics')
  }
}

/**
 * Get question analysis
 */
export const getQuestionAnalysis = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params

    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        questions: {
          orderBy: {
            order_number: 'asc'
          }
        },
        exam_answers: true
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    if (exam.exam_answers.length === 0) {
      return ApiResponseHelper.success(res, {
        message: 'No submissions available for analysis'
      }, 'Question analysis retrieved successfully')
    }

    const questionAnalysis = exam.questions.map(question => {
      if (question.question_type === 'ESSAY') {
        return {
          question_id: question.id,
          question_number: question.order_number,
          question_type: question.question_type,
          section: question.section,
          points: question.points,
          analysis: 'Manual grading required'
        }
      }

      let correctCount = 0
      const answerDistribution: any = {}

      for (const examAnswer of exam.exam_answers) {
        const answers = examAnswer.answers as any
        const studentAnswer = answers[question.id]

        if (question.question_type === 'MULTIPLE_CHOICE_COMPLEX') {
          if (Array.isArray(studentAnswer) && Array.isArray(question.correct_answer)) {
            const sortedStudent = [...studentAnswer].sort()
            const sortedCorrect = [...(question.correct_answer as any)].sort()
            
            if (JSON.stringify(sortedStudent) === JSON.stringify(sortedCorrect)) {
              correctCount++
            }
          }
          
          const answerKey = Array.isArray(studentAnswer) ? studentAnswer.sort().join(',') : 'no_answer'
          answerDistribution[answerKey] = (answerDistribution[answerKey] || 0) + 1
        } else {
          if (studentAnswer === question.correct_answer) {
            correctCount++
          }
          
          const answerKey = studentAnswer || 'no_answer'
          answerDistribution[answerKey] = (answerDistribution[answerKey] || 0) + 1
        }
      }

      const totalAnswers = exam.exam_answers.length
      const correctPercentage = (correctCount / totalAnswers) * 100

      let difficulty = 'Medium'
      if (correctPercentage >= 80) difficulty = 'Easy'
      else if (correctPercentage <= 40) difficulty = 'Hard'

      return {
        question_id: question.id,
        question_number: question.order_number,
        question_type: question.question_type,
        section: question.section,
        points: question.points,
        correct_answer: question.correct_answer,
        total_answers: totalAnswers,
        correct_count: correctCount,
        correct_percentage: Math.round(correctPercentage * 100) / 100,
        difficulty,
        answer_distribution: answerDistribution
      }
    })

    return ApiResponseHelper.success(res, {
      exam: {
        id: exam.id,
        title: exam.title,
        type: exam.type
      },
      total_participants: exam.exam_answers.length,
      questions: questionAnalysis
    }, 'Question analysis retrieved successfully')
  } catch (error) {
    console.error('Get question analysis error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve question analysis')
  }
}

/**
 * Get student exam history
 */
export const getStudentExamHistory = async (req: Request, res: Response) => {
  try {
    const { student_id } = req.params
    const { subject_id, type } = req.query

    const where: any = {
      student_id
    }

    if (subject_id) {
      where.exam = {
        subject_id: subject_id as string
      }
    }

    if (type) {
      where.exam = {
        ...where.exam,
        type: type as any
      }
    }

    const examScores = await prisma.exam_scores.findMany({
      where,
      include: {
        exam: {
          include: {
            subject: true,
            class: true
          }
        }
      },
      orderBy: {
        graded_at: 'desc'
      }
    })

    return ApiResponseHelper.success(res, examScores, 'Student exam history retrieved successfully')
  } catch (error) {
    console.error('Get student exam history error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve student exam history')
  }
}
