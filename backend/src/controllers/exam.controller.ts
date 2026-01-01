import { Request, Response } from 'express'
import { PrismaClient, ExamType, QuestionType, QuestionSection, Semester, Role } from '@prisma/client'
import { ApiResponseHelper } from '../utils/ApiResponse'
import { ApiError } from '../utils/ApiError'

const prisma = new PrismaClient()

// ============================================
// EXAM MANAGEMENT (GURU)
// ============================================

/**
 * Get all exams with filters
 * Query params: teacher_id, class_id, subject_id, type, is_published
 */
export const getExams = async (req: Request, res: Response) => {
  try {
    const { teacher_id, class_id, subject_id, type, is_published } = req.query

    const where: any = {}
    
    if (teacher_id) where.teacher_id = teacher_id as string
    if (class_id) where.class_id = class_id as string
    if (subject_id) where.subject_id = subject_id as string
    if (type) where.type = type as ExamType
    if (is_published !== undefined) where.is_published = is_published === 'true'

    const exams = await prisma.exams.findMany({
      where,
      include: {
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
        teacher: {
          select: {
            id: true,
            full_name: true
          }
        },
        questions: {
          select: {
            id: true
          }
        },
        exam_scores: {
          select: {
            id: true
          }
        },
        parent_exam: {
          select: {
            id: true,
            title: true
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
      },
      orderBy: {
        created_at: 'desc'
      }
    })

    // Add computed fields
    const examsWithStats = exams.map(exam => ({
      ...exam,
      question_count: exam.questions.length,
      participant_count: exam.exam_scores.length,
      questions: undefined,
      exam_scores: undefined
    }))

    return ApiResponseHelper.success(res, examsWithStats, 'Exams retrieved successfully')
  } catch (error) {
    console.error('Get exams error:', error)
    throw new ApiError(500, 'Failed to retrieve exams')
  }
}

/**
 * Get exam by ID with full details
 */
export const getExamById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const exam = await prisma.exams.findUnique({
      where: { id },
      include: {
        class: {
          select: {
            id: true,
            name: true,
            level: true,
            academic_year: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        subject: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        teacher: {
          select: {
            id: true,
            full_name: true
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

    return ApiResponseHelper.success(res, exam, 'Exam retrieved successfully')
  } catch (error) {
    console.error('Get exam by ID error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve exam')
  }
}

/**
 * Create new exam
 */
export const createExam = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      type,
      class_id,
      subject_id,
      teacher_id,
      start_time,
      end_time,
      duration
    } = req.body

    // Validate required fields
    if (!title || !type || !class_id || !subject_id || !teacher_id || !start_time || !end_time || !duration) {
      throw new ApiError(400, 'All required fields must be provided')
    }

    // Validate dates
    const startTime = new Date(start_time)
    const endTime = new Date(end_time)

    if (startTime >= endTime) {
      throw new ApiError(400, 'End time must be after start time')
    }

    // Create exam
    const exam = await prisma.exams.create({
      data: {
        title,
        description,
        type,
        class_id,
        subject_id,
        teacher_id,
        start_time: startTime,
        end_time: endTime,
        duration: parseInt(duration)
      },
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
        }
      }
    })

    return ApiResponseHelper.success(res, exam, 'Exam created successfully', 201)
  } catch (error) {
    console.error('Create exam error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to create exam')
  }
}

/**
 * Update exam
 */
export const updateExam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const {
      title,
      description,
      type,
      class_id,
      subject_id,
      start_time,
      end_time,
      duration
    } = req.body

    // Check if exam exists
    const existingExam = await prisma.exams.findUnique({
      where: { id }
    })

    if (!existingExam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Validate dates if provided
    if (start_time && end_time) {
      const startTime = new Date(start_time)
      const endTime = new Date(end_time)

      if (startTime >= endTime) {
        throw new ApiError(400, 'End time must be after start time')
      }
    }

    // Update exam
    const exam = await prisma.exams.update({
      where: { id },
      data: {
        title: title || undefined,
        description: description !== undefined ? description : undefined,
        type: type || undefined,
        class_id: class_id || undefined,
        subject_id: subject_id || undefined,
        start_time: start_time ? new Date(start_time) : undefined,
        end_time: end_time ? new Date(end_time) : undefined,
        duration: duration ? parseInt(duration) : undefined
      },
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
        }
      }
    })

    return ApiResponseHelper.success(res, exam, 'Exam updated successfully')
  } catch (error) {
    console.error('Update exam error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to update exam')
  }
}

/**
 * Delete exam
 */
export const deleteExam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    // Check if exam exists
    const exam = await prisma.exams.findUnique({
      where: { id },
      include: {
        exam_answers: true,
        exam_scores: true
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Check if exam has been taken
    if (exam.exam_answers.length > 0) {
      throw new ApiError(400, 'Cannot delete exam that has been taken by students')
    }

    // Delete exam (questions will be cascade deleted)
    await prisma.exams.delete({
      where: { id }
    })

    return ApiResponseHelper.success(res, null, 'Exam deleted successfully')
  } catch (error) {
    console.error('Delete exam error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to delete exam')
  }
}

/**
 * Publish/Unpublish exam
 */
export const togglePublishExam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    // Check if exam exists
    const exam = await prisma.exams.findUnique({
      where: { id },
      include: {
        questions: true
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Validate exam has questions before publishing
    if (!exam.is_published && exam.questions.length === 0) {
      throw new ApiError(400, 'Cannot publish exam without questions')
    }

    // Toggle publish status
    const updatedExam = await prisma.exams.update({
      where: { id },
      data: {
        is_published: !exam.is_published
      }
    })

    // If this is a parent exam, also update all child exams (linked exams)
    if (updatedExam.is_published) {
      await prisma.exams.updateMany({
        where: {
          parent_exam_id: id
        },
        data: {
          is_published: true
        }
      })
    } else {
      // If unpublishing, also unpublish all child exams
      await prisma.exams.updateMany({
        where: {
          parent_exam_id: id
        },
        data: {
          is_published: false
        }
      })
    }

    return ApiResponseHelper.success(
      res, 
      updatedExam, 
      `Exam ${updatedExam.is_published ? 'published' : 'unpublished'} successfully (including linked exams)`
    )
  } catch (error) {
    console.error('Toggle publish exam error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to toggle publish exam')
  }
}

// ============================================
// QUESTION MANAGEMENT
// ============================================

/**
 * Add question to exam
 */
export const addQuestion = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params
    const {
      section,
      question_text,
      question_type,
      question_image_url,
      question_video_url,
      question_video_type,
      option_a,
      option_b,
      option_c,
      option_d,
      option_e,
      option_a_image_url,
      option_b_image_url,
      option_c_image_url,
      option_d_image_url,
      option_e_image_url,
      correct_answer,
      points,
      order_number
    } = req.body

    // Validate required fields
    if (!question_text || !question_type || !section) {
      throw new ApiError(400, 'Question text, type, and section are required')
    }

    // Validate section matches question type
    if (section === 'ESSAY' && question_type !== 'ESSAY') {
      throw new ApiError(400, 'Essay section can only contain essay questions')
    }

    if (section === 'OBJECTIVE' && question_type === 'ESSAY') {
      throw new ApiError(400, 'Objective section cannot contain essay questions')
    }

    // Validate options for non-essay questions
    if (question_type !== 'ESSAY') {
      if (question_type === 'TRUE_FALSE') {
        // True/False doesn't need options A-E
        if (!correct_answer || !['TRUE', 'FALSE'].includes(correct_answer)) {
          throw new ApiError(400, 'True/False questions must have correct_answer as TRUE or FALSE')
        }
      } else {
        // Multiple Choice and Multiple Choice Complex need options
        if (!option_a || !option_b || !option_c || !option_d || !option_e) {
          throw new ApiError(400, 'All options (A-E) are required for multiple choice questions')
        }

        if (!correct_answer) {
          throw new ApiError(400, 'Correct answer is required')
        }

        // Validate correct_answer format
        if (question_type === 'MULTIPLE_CHOICE') {
          if (!['A', 'B', 'C', 'D', 'E'].includes(correct_answer)) {
            throw new ApiError(400, 'Correct answer must be A, B, C, D, or E for multiple choice')
          }
        } else if (question_type === 'MULTIPLE_CHOICE_COMPLEX') {
          // For complex, correct_answer should be an array
          if (!Array.isArray(correct_answer) || correct_answer.length === 0) {
            throw new ApiError(400, 'Correct answer must be an array of options for multiple choice complex')
          }
          
          // Validate each answer is valid
          const validOptions = ['A', 'B', 'C', 'D', 'E']
          for (const ans of correct_answer) {
            if (!validOptions.includes(ans)) {
              throw new ApiError(400, 'Each correct answer must be A, B, C, D, or E')
            }
          }
        }
      }
    }

    // Get current max order_number if not provided
    let finalOrderNumber = order_number
    if (!finalOrderNumber) {
      const lastQuestion = await prisma.questions.findFirst({
        where: { exam_id },
        orderBy: { order_number: 'desc' }
      })
      finalOrderNumber = lastQuestion ? lastQuestion.order_number + 1 : 1
    }

    // Get exam details for bank soal metadata
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        class: {
          include: {
            academic_year: true
          }
        },
        subject: true,
        teacher: true
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Create question with media support
    const question = await prisma.questions.create({
      data: {
        exam_id,
        section,
        question_text,
        question_type,
        question_image_url: question_image_url || undefined,
        question_video_url: question_video_url || undefined,
        question_video_type: question_video_type || undefined,
        option_a: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_a : undefined,
        option_b: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_b : undefined,
        option_c: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_c : undefined,
        option_d: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_d : undefined,
        option_e: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_e : undefined,
        option_a_image_url: option_a_image_url || undefined,
        option_b_image_url: option_b_image_url || undefined,
        option_c_image_url: option_c_image_url || undefined,
        option_d_image_url: option_d_image_url || undefined,
        option_e_image_url: option_e_image_url || undefined,
        correct_answer: question_type !== 'ESSAY' ? correct_answer : undefined,
        points: points || 1,
        order_number: finalOrderNumber
      }
    })

    // AUTO-SAVE TO QUESTION BANK
    try {
      await prisma.question_bank.create({
        data: {
          source_question_id: question.id,
          subject_id: exam.subject_id,
          exam_type: exam.type,
          class_level: exam.class.level,
          academic_year_id: exam.class.academic_year_id,
          section,
          question_text,
          question_type,
          option_a: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_a : null,
          option_b: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_b : null,
          option_c: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_c : null,
          option_d: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_d : null,
          option_e: question_type !== 'ESSAY' && question_type !== 'TRUE_FALSE' ? option_e : null,
          correct_answer: question_type !== 'ESSAY' ? correct_answer : null,
          points: points || 1,
          tags: [exam.type, exam.class.level, exam.subject.name],
          created_by: exam.teacher_id,
          usage_count: 1,
          last_used_at: new Date()
        }
      })
    } catch (bankError) {
      // Log error but don't fail the main operation
      console.error('Failed to save to question bank:', bankError)
    }

    return ApiResponseHelper.success(res, question, 'Question added successfully', 201)
  } catch (error) {
    console.error('Add question error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to add question')
  }
}

/**
 * Update question
 */
export const updateQuestion = async (req: Request, res: Response) => {
  try {
    const { id: exam_id, question_id } = req.params
    const {
      section,
      question_text,
      question_type,
      option_a,
      option_b,
      option_c,
      option_d,
      option_e,
      correct_answer,
      points,
      order_number
    } = req.body

    // Check if question exists
    const existingQuestion = await prisma.questions.findFirst({
      where: {
        id: question_id,
        exam_id
      }
    })

    if (!existingQuestion) {
      throw new ApiError(404, 'Question not found')
    }

    // Build update data
    const updateData: any = {}
    
    if (section !== undefined) updateData.section = section
    if (question_text !== undefined) updateData.question_text = question_text
    if (question_type !== undefined) updateData.question_type = question_type
    if (points !== undefined) updateData.points = points
    if (order_number !== undefined) updateData.order_number = order_number

    // Handle options based on question type
    const finalQuestionType = question_type || existingQuestion.question_type
    
    if (finalQuestionType !== 'ESSAY' && finalQuestionType !== 'TRUE_FALSE') {
      if (option_a !== undefined) updateData.option_a = option_a
      if (option_b !== undefined) updateData.option_b = option_b
      if (option_c !== undefined) updateData.option_c = option_c
      if (option_d !== undefined) updateData.option_d = option_d
      if (option_e !== undefined) updateData.option_e = option_e
    }

    if (correct_answer !== undefined && finalQuestionType !== 'ESSAY') {
      updateData.correct_answer = correct_answer
    }

    // Update question
    const question = await prisma.questions.update({
      where: { id: question_id },
      data: updateData
    })

    return ApiResponseHelper.success(res, question, 'Question updated successfully')
  } catch (error) {
    console.error('Update question error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to update question')
  }
}

/**
 * Delete question
 */
export const deleteQuestion = async (req: Request, res: Response) => {
  try {
    const { id: exam_id, question_id } = req.params

    // Check if question exists
    const question = await prisma.questions.findFirst({
      where: {
        id: question_id,
        exam_id
      }
    })

    if (!question) {
      throw new ApiError(404, 'Question not found')
    }

    // Delete question
    await prisma.questions.delete({
      where: { id: question_id }
    })

    return ApiResponseHelper.success(res, null, 'Question deleted successfully')
  } catch (error) {
    console.error('Delete question error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to delete question')
  }
}

/**
 * Bulk add questions
 */
export const bulkAddQuestions = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params
    const { questions } = req.body

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new ApiError(400, 'Questions array is required')
    }

    // Validate exam exists
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[]
    }

    // Get current max order_number
    const lastQuestion = await prisma.questions.findFirst({
      where: { exam_id },
      orderBy: { order_number: 'desc' }
    })
    let currentOrder = lastQuestion ? lastQuestion.order_number : 0

    for (const questionData of questions) {
      try {
        currentOrder++
        
        await prisma.questions.create({
          data: {
            exam_id,
            section: questionData.section || 'OBJECTIVE',
            question_text: questionData.question_text,
            question_type: questionData.question_type,
            option_a: questionData.option_a || null,
            option_b: questionData.option_b || null,
            option_c: questionData.option_c || null,
            option_d: questionData.option_d || null,
            option_e: questionData.option_e || null,
            correct_answer: questionData.correct_answer || null,
            points: questionData.points || 1,
            order_number: questionData.order_number || currentOrder
          }
        })

        results.success++
      } catch (error) {
        results.failed++
        results.errors.push({
          question: questionData.question_text?.substring(0, 50),
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return ApiResponseHelper.success(res, results, 'Bulk add questions completed')
  } catch (error) {
    console.error('Bulk add questions error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to bulk add questions')
  }
}

// ============================================
// EXAM TAKING (SISWA)
// ============================================

/**
 * Get available exams for student
 */
export const getAvailableExams = async (req: Request, res: Response) => {
  try {
    const { student_id } = req.query

    if (!student_id) {
      throw new ApiError(400, 'student_id is required')
    }

    // Get student's class
    const student = await prisma.users.findUnique({
      where: { id: student_id as string },
      select: { class_id: true }
    })

    if (!student || !student.class_id) {
      throw new ApiError(404, 'Student or class not found')
    }

    const currentTime = new Date()

    // Get published exams for student's class (including linked exams via parent_exam_id)
    const exams = await prisma.exams.findMany({
      where: {
        class_id: student.class_id,
        is_published: true,
        OR: [
          { parent_exam_id: null }, // Original exams
          { parent_exam_id: { not: null } } // Linked/copied exams
        ]
      },
      include: {
        class: {
          select: {
            id: true,
            name: true,
            academic_year: {
              select: {
                id: true,
                name: true,
                semester1_start: true,
                semester1_end: true,
                semester2_start: true,
                semester2_end: true
              }
            }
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
            points: true
          }
        },
        exam_answers: {
          where: {
            student_id: student_id as string
          },
          select: {
            id: true,
            submitted_at: true
          }
        },
        exam_scores: {
          where: {
            student_id: student_id as string
          },
          select: {
            id: true,
            score: true,
            max_score: true,
            percentage: true
          }
        }
      },
      orderBy: {
        start_time: 'asc'
      }
    })

    // Iterate exams and filter out those explicitly denied by homeroom permissions
    const examsWithStatus: any[] = []
    const suppressed: any[] = []

    for (const exam of exams) {
      const hasSubmitted = exam.exam_answers.length > 0 && exam.exam_answers[0].submitted_at !== null
      const score = exam.exam_scores[0] || null

      // Determine semester for this exam based on class academic year
      const ay = exam.class?.academic_year
      let examSemester: 'GANJIL' | 'GENAP' = 'GANJIL'
      if (ay) {
        const start = new Date(exam.start_time)
        const s1 = new Date(ay.semester1_start)
        const e1 = new Date(ay.semester1_end)
        if (start >= s1 && start <= e1) examSemester = 'GANJIL'
        else examSemester = 'GENAP'
      }

      // Check permission for this student, exam type, academic year and semester
      const perm = await prisma.exam_permissions.findUnique({
        where: {
          student_id_exam_type_academic_year_id_semester: {
            student_id: student_id as string,
            exam_type: exam.type as any,
            academic_year_id: exam.class?.academic_year?.id,
            semester: examSemester as any
          }
        }
      })

      if (perm && perm.allowed === false) {
        // suppressed for this student
        suppressed.push({ exam_id: exam.id, title: exam.title, reason: perm.reason })
        continue
      }

      let status = 'upcoming'
      if (currentTime < exam.start_time) {
        status = 'upcoming'
      } else if (currentTime > exam.end_time) {
        status = hasSubmitted ? 'completed' : 'missed'
      } else {
        status = hasSubmitted ? 'completed' : 'ongoing'
      }

      const totalPoints = exam.questions.reduce((sum, q) => sum + q.points, 0)

      examsWithStatus.push({
        id: exam.id,
        title: exam.title,
        description: exam.description,
        type: exam.type,
        is_published: exam.is_published,
        subject: exam.subject,
        start_time: exam.start_time,
        end_time: exam.end_time,
        duration: exam.duration,
        question_count: exam.questions.length,
        total_points: totalPoints,
        status,
        has_submitted: hasSubmitted,
        submitted_at: exam.exam_answers[0]?.submitted_at || null,
        score: score
      })
    }

    // Return both visible exams and suppressed list so student UI can show reasons if needed
    return ApiResponseHelper.success(res, { exams: examsWithStatus, suppressed }, 'Available exams retrieved successfully')
  } catch (error) {
    console.error('Get available exams error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve available exams')
  }
}

/**
 * Start exam (check eligibility and get questions)
 */
export const startExam = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params
    const { student_id } = req.query

    if (!student_id) {
      throw new ApiError(400, 'student_id is required')
    }

    // Get exam with questions
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        class: {
          include: {
            academic_year: true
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
          orderBy: {
            order_number: 'asc'
          },
          select: {
            id: true,
            section: true,
            question_text: true,
            question_type: true,
            option_a: true,
            option_b: true,
            option_c: true,
            option_d: true,
            option_e: true,
            points: true,
            order_number: true
            // Don't include correct_answer for students
          }
        },
        exam_answers: {
          where: {
            student_id: student_id as string
          }
        }
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Check if exam is published
    if (!exam.is_published) {
      throw new ApiError(403, 'Exam is not published yet')
    }

    // Check if student already submitted
    if (exam.exam_answers.length > 0) {
      throw new ApiError(400, 'You have already submitted this exam')
    }

    // Check homeroom permission for this student (deny if explicitly not allowed)
    const ay = exam.class?.academic_year
    let examSemester: 'GANJIL' | 'GENAP' = 'GANJIL'
    if (ay) {
      const start = new Date(exam.start_time)
      const s1 = new Date(ay.semester1_start)
      const e1 = new Date(ay.semester1_end)
      if (start >= s1 && start <= e1) examSemester = 'GANJIL'
      else examSemester = 'GENAP'
    }

    const perm = await prisma.exam_permissions.findUnique({
      where: {
        student_id_exam_type_academic_year_id_semester: {
          student_id: student_id as string,
          exam_type: exam.type as any,
          academic_year_id: exam.class?.academic_year?.id,
          semester: examSemester as any
        }
      }
    })

    if (perm && perm.allowed === false) {
      throw new ApiError(403, perm.reason || 'Your homeroom teacher has not allowed you to take this exam')
    }

    // Check time eligibility
    const currentTime = new Date()
    if (currentTime < exam.start_time) {
      throw new ApiError(403, 'Exam has not started yet')
    }
    if (currentTime > exam.end_time) {
      throw new ApiError(403, 'Exam has ended')
    }

    // Check if student is in the correct class
    const student = await prisma.users.findUnique({
      where: { id: student_id as string },
      select: { class_id: true }
    })

    if (!student || student.class_id !== exam.class_id) {
      throw new ApiError(403, 'You are not enrolled in this class')
    }

    // Calculate remaining time
    const remainingTime = Math.floor((exam.end_time.getTime() - currentTime.getTime()) / 1000 / 60) // in minutes
    const effectiveDuration = Math.min(exam.duration, remainingTime)

    // Return exam data without correct answers
    const examData = {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      type: exam.type,
      subject: exam.subject,
      duration: effectiveDuration,
      start_time: exam.start_time,
      end_time: exam.end_time,
      questions: exam.questions
    }

    return ApiResponseHelper.success(res, examData, 'Exam started successfully')
  } catch (error) {
    console.error('Start exam error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to start exam')
  }
}

/**
 * Submit or auto-save exam answers
 */
export const submitExamAnswers = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params
    const { student_id, answers, is_final_submit } = req.body

    if (!student_id || !answers) {
      throw new ApiError(400, 'student_id and answers are required')
    }

    // Validate exam exists and is published
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        questions: true,
        class: {
          include: {
            academic_year: true
          }
        },
        subject: true
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    if (!exam.is_published) {
      throw new ApiError(403, 'Exam is not published')
    }

    // Check time eligibility
    const currentTime = new Date()
    if (currentTime > exam.end_time) {
      throw new ApiError(403, 'Exam time has ended')
    }

    // Save or update answers with submitted_at timestamp
    const examAnswer = await prisma.exam_answers.upsert({
      where: {
        exam_id_student_id: {
          exam_id,
          student_id
        }
      },
      create: {
        exam_id,
        student_id,
        answers,
        submitted_at: is_final_submit ? new Date() : undefined
      },
      update: {
        answers,
        submitted_at: is_final_submit ? new Date() : undefined
      }
    })

    // If final submit, trigger auto-grading
    if (is_final_submit) {
      await autoGradeExam(exam_id, student_id, exam)
      
      // Auto-integrate to student grades after grading
      try {
        await autoIntegrateExamScore(exam_id, student_id, exam)
      } catch (error) {
        console.error('Auto-integration failed:', error)
        // Don't fail the submission if integration fails
      }
    }

    return ApiResponseHelper.success(
      res, 
      examAnswer, 
      is_final_submit ? 'Exam submitted successfully' : 'Answers saved successfully'
    )
  } catch (error) {
    console.error('Submit exam answers error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to submit exam answers')
  }
}

/**
 * Auto-grade exam (for objective questions)
 */
async function autoGradeExam(exam_id: string, student_id: string, exam?: any) {
  try {
    // Get exam with questions if not provided
    if (!exam) {
      exam = await prisma.exams.findUnique({
        where: { id: exam_id },
        include: { questions: true }
      })
    }

    // Get student answers
    const examAnswer = await prisma.exam_answers.findUnique({
      where: {
        exam_id_student_id: {
          exam_id,
          student_id
        }
      }
    })

    if (!examAnswer) {
      throw new Error('Exam answers not found')
    }

    let totalScore = 0
    let maxScore = 0

    // Calculate score for each question
    for (const question of exam.questions) {
      maxScore += question.points

      // Skip essay questions (manual grading required)
      if (question.question_type === 'ESSAY') {
        continue
      }

      const answers = examAnswer.answers as any
      const studentAnswer = answers[question.id]
      const correctAnswer = question.correct_answer

      // Grade based on question type
      if (question.question_type === 'MULTIPLE_CHOICE' || question.question_type === 'TRUE_FALSE') {
        // Case-insensitive comparison (students may submit lowercase answers)
        if (typeof studentAnswer === 'string' && typeof correctAnswer === 'string') {
          if (studentAnswer.trim().toUpperCase() === correctAnswer.trim().toUpperCase()) {
            totalScore += question.points
          }
        }
      } else if (question.question_type === 'MULTIPLE_CHOICE_COMPLEX') {
        // Compare arrays case-insensitively
        if (Array.isArray(studentAnswer) && Array.isArray(correctAnswer)) {
          const sortedStudent = [...studentAnswer].map((v: any) => typeof v === 'string' ? v.trim().toUpperCase() : v).sort()
          const sortedCorrect = [...correctAnswer].map((v: any) => typeof v === 'string' ? v.trim().toUpperCase() : v).sort()
          
          if (JSON.stringify(sortedStudent) === JSON.stringify(sortedCorrect)) {
            totalScore += question.points
          }
        }
      }
    }

    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0

    // Log computed result for traceability
    console.info(`Auto-grade result for exam ${exam_id}, student ${student_id}: ${totalScore}/${maxScore} (${percentage.toFixed(2)}%)`)

    // Save or update score
    await prisma.exam_scores.upsert({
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

    return { totalScore, maxScore, percentage }
  } catch (error) {
    console.error('Auto-grade exam error:', error)
    throw error
  }
}

/**
 * Get exam result for student
 */
export const getExamResult = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params
    const { student_id } = req.query

    if (!student_id) {
      throw new ApiError(400, 'student_id is required')
    }

    // Get exam with questions and student's answers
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
        },
        exam_answers: {
          where: {
            student_id: student_id as string
          }
        },
        exam_scores: {
          where: {
            student_id: student_id as string
          }
        }
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    if (exam.exam_answers.length === 0) {
      throw new ApiError(404, 'You have not taken this exam')
    }

    const studentAnswers = exam.exam_answers[0].answers as any
    const score = exam.exam_scores[0] || null

    // Build result with question details
    const questionsWithAnswers = exam.questions.map(question => {
      const studentAnswer = studentAnswers[question.id]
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

    const result = {
      exam: {
        id: exam.id,
        title: exam.title,
        type: exam.type,
        subject: exam.subject
      },
      score: score,
      submitted_at: exam.exam_answers[0].submitted_at,
      questions: questionsWithAnswers
    }

    return ApiResponseHelper.success(res, result, 'Exam result retrieved successfully')
  } catch (error) {
    console.error('Get exam result error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve exam result')
  }
}

/**
 * Copy exam to other classes
 */
export const copyExamToClasses = async (req: Request, res: Response) => {
  try {
    const { id: source_exam_id } = req.params
    const { target_class_ids, copy_questions } = req.body

    if (!Array.isArray(target_class_ids) || target_class_ids.length === 0) {
      throw new ApiError(400, 'target_class_ids array is required')
    }

    // Get source exam with all details
    const sourceExam = await prisma.exams.findUnique({
      where: { id: source_exam_id },
      include: {
        questions: {
          orderBy: {
            order_number: 'asc'
          }
        },
        class: {
          include: {
            academic_year: true
          }
        }
      }
    })

    if (!sourceExam) {
      throw new ApiError(404, 'Source exam not found')
    }

    const results = {
      success: 0,
      failed: 0,
      created_exams: [] as any[],
      errors: [] as any[]
    }

    // Copy exam to each target class
    for (const target_class_id of target_class_ids) {
      try {
        // Validate target class exists and is in same academic year
        const targetClass = await prisma.classes.findUnique({
          where: { id: target_class_id },
          include: {
            academic_year: true
          }
        })

        if (!targetClass) {
          results.failed++
          results.errors.push({
            class_id: target_class_id,
            error: 'Class not found'
          })
          continue
        }

        // Check if same academic year
        if (targetClass.academic_year_id !== sourceExam.class.academic_year_id) {
          results.failed++
          results.errors.push({
            class_id: target_class_id,
            class_name: targetClass.name,
            error: 'Class is not in the same academic year'
          })
          continue
        }

        // Check if exam already exists for this class
        const existingExam = await prisma.exams.findFirst({
          where: {
            title: sourceExam.title,
            class_id: target_class_id,
            subject_id: sourceExam.subject_id,
            type: sourceExam.type
          }
        })

        if (existingExam) {
          results.failed++
          results.errors.push({
            class_id: target_class_id,
            class_name: targetClass.name,
            error: 'Exam with same title already exists for this class'
          })
          continue
        }

        // Create new exam with parent_exam_id
        const newExam = await prisma.exams.create({
          data: {
            title: sourceExam.title,
            description: sourceExam.description,
            type: sourceExam.type,
            class_id: target_class_id,
            subject_id: sourceExam.subject_id,
            teacher_id: sourceExam.teacher_id,
            start_time: sourceExam.start_time,
            end_time: sourceExam.end_time,
            duration: sourceExam.duration,
            parent_exam_id: source_exam_id, // Link to parent exam
            is_published: false // Always create as draft
          },
          include: {
            class: {
              select: {
                id: true,
                name: true
              }
            }
          }
        })

        // Copy questions if requested
        if (copy_questions && sourceExam.questions.length > 0) {
          const questionsToCreate = sourceExam.questions.map(q => ({
            exam_id: newExam.id,
            section: q.section,
            question_text: q.question_text,
            question_type: q.question_type,
            option_a: q.option_a,
            option_b: q.option_b,
            option_c: q.option_c,
            option_d: q.option_d,
            option_e: q.option_e,
            correct_answer: q.correct_answer as any,
            points: q.points,
            order_number: q.order_number
          }))

          await prisma.questions.createMany({
            data: questionsToCreate
          })

          // Update usage count in question bank
          for (const question of sourceExam.questions) {
            try {
              await prisma.question_bank.updateMany({
                where: {
                  source_question_id: question.id
                },
                data: {
                  usage_count: {
                    increment: 1
                  },
                  last_used_at: new Date()
                }
              })
            } catch (bankError) {
              console.error('Failed to update question bank usage:', bankError)
            }
          }
        }

        results.success++
        results.created_exams.push({
          id: newExam.id,
          title: newExam.title,
          class: newExam.class,
          question_count: copy_questions ? sourceExam.questions.length : 0
        })

      } catch (error) {
        results.failed++
        results.errors.push({
          class_id: target_class_id,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return ApiResponseHelper.success(
      res, 
      results, 
      `Exam copied successfully to ${results.success} class(es)`
    )
  } catch (error) {
    console.error('Copy exam to classes error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to copy exam to classes')
  }
}

/**
 * Get available classes for copying exam
 * Returns classes in same academic year, same level, and same subject assignment
 */
export const getAvailableClassesForCopy = async (req: Request, res: Response) => {
  try {
    const { id: exam_id } = req.params

    // Get exam details
    const exam = await prisma.exams.findUnique({
      where: { id: exam_id },
      include: {
        class: {
          include: {
            academic_year: true,
            major: true
          }
        },
        subject: true
      }
    })

    if (!exam) {
      throw new ApiError(404, 'Exam not found')
    }

    // Get all classes in same academic year and level
    const availableClasses = await prisma.classes.findMany({
      where: {
        academic_year_id: exam.class.academic_year_id,
        level: exam.class.level,
        id: {
          not: exam.class_id // Exclude source class
        },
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
        students: {
          select: {
            id: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    })

    // Filter classes that have teacher assignment for this subject
    const classesWithAssignment = []
    
    for (const cls of availableClasses) {
      const hasAssignment = await prisma.teacher_assignments.findFirst({
        where: {
          class_id: cls.id,
          subject_id: exam.subject_id,
          teacher_id: exam.teacher_id,
          is_active: true
        }
      })

      if (hasAssignment) {
        classesWithAssignment.push({
          id: cls.id,
          name: cls.name,
          level: cls.level,
          major: cls.major,
          student_count: cls.students.length
        })
      }
    }

    return ApiResponseHelper.success(
      res, 
      {
        source_exam: {
          id: exam.id,
          title: exam.title,
          class: {
            id: exam.class.id,
            name: exam.class.name
          }
        },
        available_classes: classesWithAssignment
      },
      'Available classes retrieved successfully'
    )
  } catch (error) {
    console.error('Get available classes for copy error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve available classes')
  }
}

/**
 * Auto-integrate exam score to student grades
 * Called automatically after exam submission and grading
 */
async function autoIntegrateExamScore(exam_id: string, student_id: string, exam?: any) {
  try {
    // Get exam with full details if not provided
    if (!exam) {
      exam = await prisma.exams.findUnique({
        where: { id: exam_id },
        include: {
          class: {
            include: {
              academic_year: true
            }
          },
          subject: true
        }
      })
    }

    if (!exam) {
      throw new Error('Exam not found')
    }

    // Get exam score
    const examScore = await prisma.exam_scores.findUnique({
      where: {
        exam_id_student_id: {
          exam_id,
          student_id
        }
      }
    })

    if (!examScore) {
      console.log('No exam score found for integration')
      return
    }

    // Map exam type to grade component
    const componentMap: Record<string, string> = {
      'QUIZ': 'FORMATIF',
      'SBTS': 'SBTS',
      'SAS': 'SAS'
    }

    const componentType = componentMap[exam.type]

    // Get grade component
    const gradeComponent = await prisma.grade_components.findUnique({
      where: { component: componentType as any }
    })

    if (!gradeComponent) {
      console.error(`Grade component ${componentType} not found for exam ${exam_id} (subject ${exam.subject.id})`)
      return
    }

    console.info(`Integrating exam ${exam_id} score for student ${student_id}: component ${componentType} -> grade_component_id ${gradeComponent.id}`)

    // Determine semester based on current date
    const currentDate = new Date()
    const semester = currentDate >= exam.class.academic_year.semester2_start 
      ? 'GENAP' as Semester
      : 'GANJIL' as Semester

    // For QUIZ (Formatif), calculate average of all quizzes
    if (exam.type === 'QUIZ') {
      // Get all quiz exams for this class and subject
      const allQuizzes = await prisma.exams.findMany({
        where: {
          type: 'QUIZ' as ExamType,
          subject_id: exam.subject_id,
          class_id: exam.class_id,
          is_published: true
        },
        include: {
          exam_scores: {
            where: {
              student_id
            }
          }
        }
      })

      // Calculate average
      const scores = allQuizzes
        .map(q => q.exam_scores[0]?.percentage)
        .filter(s => s !== undefined)

      if (scores.length > 0) {
        const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length

        await prisma.student_grades.upsert({
          where: {
            student_id_subject_id_academic_year_id_grade_component_id_semester: {
              student_id,
              subject_id: exam.subject_id,
              academic_year_id: exam.class.academic_year_id,
              grade_component_id: gradeComponent.id,
              semester
            }
          },
          create: {
            student_id,
            subject_id: exam.subject_id,
            academic_year_id: exam.class.academic_year_id,
            grade_component_id: gradeComponent.id,
            semester,
            score: averageScore
          },
          update: {
            score: averageScore
          }
        })

        console.log(`✅ Auto-integrated QUIZ average (${averageScore.toFixed(2)}) for student ${student_id}`)
      }
    } else {
      // For SBTS and SAS, directly use the exam score
      await prisma.student_grades.upsert({
        where: {
          student_id_subject_id_academic_year_id_grade_component_id_semester: {
            student_id,
            subject_id: exam.subject_id,
            academic_year_id: exam.class.academic_year_id,
            grade_component_id: gradeComponent.id,
            semester
          }
        },
        create: {
          student_id,
          subject_id: exam.subject_id,
          academic_year_id: exam.class.academic_year_id,
          grade_component_id: gradeComponent.id,
          semester,
          score: examScore.percentage
        },
        update: {
          score: examScore.percentage
        }
      })

      console.log(`✅ Auto-integrated ${exam.type} score (${examScore.percentage.toFixed(2)}) for student ${student_id}`)
    }

    // Generate report grades
    await generateReportGradesForStudent(
      student_id,
      exam.subject_id,
      exam.class.academic_year_id,
      semester
    )

    console.log(`✅ Report grades generated for student ${student_id}`)
  } catch (error) {
    console.error('Auto-integrate exam score error:', error)
    throw error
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

// Export auto-grade and auto-integrate functions for use in other controllers
export { autoGradeExam, autoIntegrateExamScore }
