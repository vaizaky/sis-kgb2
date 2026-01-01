import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import multer = require('multer')
import path = require('path')
import fs = require('fs')

const prisma = new PrismaClient()

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/submissions')
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }
    
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + path.extname(file.originalname))
  }
})

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
})

// Get all submissions (for teachers to see all submissions)
export const getSubmissions = async (req: Request, res: Response) => {
  try {
    const { assignment_id, student_id, limit = '100', page = '1' } = req.query
    const user = (req as any).user

    const pageNum = parseInt(page as string)
    const limitNum = parseInt(limit as string)
    const skip = (pageNum - 1) * limitNum

    const where: any = {}

    // If user is a student, only show their submissions
    if (user.role === 'STUDENT') {
      where.student_id = user.id
    }

    if (assignment_id) where.assignment_id = assignment_id as string
    if (student_id) where.student_id = student_id as string

    const [submissions, total] = await Promise.all([
      prisma.submissions.findMany({
        where,
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              deadline: true,
              max_score: true,
              class: {
                select: {
                  id: true,
                  name: true
                }
              },
              subject: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          },
          student: {
            select: {
              id: true,
              full_name: true,
              nis: true
            }
          }
        },
        orderBy: {
          submitted_at: 'desc'
        },
        skip,
        take: limitNum
      }),
      prisma.submissions.count({ where })
    ])

    return res.json({
      success: true,
      message: 'Submissions retrieved successfully',
      data: submissions,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    })
  } catch (error) {
    console.error('Get submissions error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve submissions'
    })
  }
}

// Get submission by ID
export const getSubmissionById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const user = (req as any).user

    const submission = await prisma.submissions.findUnique({
      where: { id },
      include: {
        assignment: {
          select: {
            id: true,
            title: true,
            description: true,
            deadline: true,
            max_score: true,
            class: {
              select: {
                id: true,
                name: true
              }
            },
            subject: {
              select: {
                id: true,
                name: true
              }
            },
            teacher: {
              select: {
                id: true,
                full_name: true
              }
            }
          }
        },
        student: {
          select: {
            id: true,
            full_name: true,
            nis: true
          }
        }
      }
    })

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      })
    }

    // Check authorization
    if (user.role === 'STUDENT' && submission.student_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this submission'
      })
    }

    if (user.role === 'TEACHER' && submission.assignment.teacher.id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this submission'
      })
    }

    return res.json({
      success: true,
      message: 'Submission retrieved successfully',
      data: submission
    })
  } catch (error) {
    console.error('Get submission error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve submission'
    })
  }
}

// Create or update submission (student submits assignment)
export const submitAssignment = async (req: Request, res: Response) => {
  try {
    const { assignment_id, content } = req.body
    const user = (req as any).user
    const file = req.file

    if (!assignment_id) {
      return res.status(400).json({
        success: false,
        message: 'Assignment ID is required'
      })
    }

    if (!content && !file) {
      return res.status(400).json({
        success: false,
        message: 'Content or file is required'
      })
    }

    // Check if assignment exists
    const assignment = await prisma.assignments.findUnique({
      where: { id: assignment_id }
    })

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      })
    }

    // Check if assignment is published
    if (!assignment.is_published) {
      return res.status(400).json({
        success: false,
        message: 'Assignment is not published yet'
      })
    }

    // Check if deadline has passed
    if (new Date() > new Date(assignment.deadline)) {
      return res.status(400).json({
        success: false,
        message: 'Assignment deadline has passed'
      })
    }

    // Check if submission already exists
    const existingSubmission = await prisma.submissions.findUnique({
      where: {
        assignment_id_student_id: {
          assignment_id,
          student_id: user.id
        }
      }
    })

    // If submission exists and resubmit is not allowed
    if (existingSubmission && !assignment.allow_resubmit) {
      return res.status(400).json({
        success: false,
        message: 'Resubmission is not allowed for this assignment'
      })
    }

    const submissionData: any = {
      content: content || null
    }

    if (file) {
      // If updating and old file exists, delete it
      if (existingSubmission?.file_url) {
        const oldFilePath = path.join(__dirname, '../..', existingSubmission.file_url)
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath)
        }
      }

      submissionData.file_url = `/uploads/submissions/${file.filename}`
      submissionData.file_name = file.originalname
      submissionData.file_size = file.size
    }

    let submission

    if (existingSubmission) {
      // Update existing submission
      submission = await prisma.submissions.update({
        where: { id: existingSubmission.id },
        data: {
          ...submissionData,
          submitted_at: new Date()
        },
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              deadline: true,
              max_score: true
            }
          },
          student: {
            select: {
              id: true,
              full_name: true,
              nis: true
            }
          }
        }
      })
    } else {
      // Create new submission
      submission = await prisma.submissions.create({
        data: {
          assignment_id,
          student_id: user.id,
          ...submissionData
        },
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              deadline: true,
              max_score: true
            }
          },
          student: {
            select: {
              id: true,
              full_name: true,
              nis: true
            }
          }
        }
      })
    }

    return res.status(existingSubmission ? 200 : 201).json({
      success: true,
      message: existingSubmission ? 'Assignment resubmitted successfully' : 'Assignment submitted successfully',
      data: submission
    })
  } catch (error) {
    console.error('Submit assignment error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to submit assignment'
    })
  }
}

// Grade submission (teacher grades student's submission)
export const gradeSubmission = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { score, feedback } = req.body
    const user = (req as any).user

    if (score === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Score is required'
      })
    }

    const submission = await prisma.submissions.findUnique({
      where: { id },
      include: {
        assignment: {
          select: {
            teacher_id: true,
            max_score: true
          }
        }
      }
    })

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      })
    }

    // Check authorization
    if (user.role === 'TEACHER' && submission.assignment.teacher_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to grade this submission'
      })
    }

    // Validate score
    const scoreNum = parseInt(score)
    if (scoreNum < 0 || scoreNum > submission.assignment.max_score) {
      return res.status(400).json({
        success: false,
        message: `Score must be between 0 and ${submission.assignment.max_score}`
      })
    }

    const gradedSubmission = await prisma.submissions.update({
      where: { id },
      data: {
        score: scoreNum,
        feedback: feedback || null,
        graded_at: new Date()
      },
      include: {
        assignment: {
          select: {
            id: true,
            title: true,
            deadline: true,
            max_score: true
          }
        },
        student: {
          select: {
            id: true,
            full_name: true,
            nis: true
          }
        }
      }
    })

    return res.json({
      success: true,
      message: 'Submission graded successfully',
      data: gradedSubmission
    })
  } catch (error) {
    console.error('Grade submission error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to grade submission'
    })
  }
}

// Delete submission
export const deleteSubmission = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const user = (req as any).user

    const submission = await prisma.submissions.findUnique({
      where: { id }
    })

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      })
    }

    // Only student who submitted or admin can delete
    if (user.role === 'STUDENT' && submission.student_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this submission'
      })
    }

    // Delete file if exists
    if (submission.file_url) {
      const filePath = path.join(__dirname, '../..', submission.file_url)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
    }

    await prisma.submissions.delete({
      where: { id }
    })

    return res.json({
      success: true,
      message: 'Submission deleted successfully',
      data: null
    })
  } catch (error) {
    console.error('Delete submission error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to delete submission'
    })
  }
}

// Get submissions by assignment ID (for teachers to see all submissions for an assignment)
export const getSubmissionsByAssignment = async (req: Request, res: Response) => {
  try {
    const { assignment_id } = req.params
    const user = (req as any).user

    // Check if assignment exists
    const assignment = await prisma.assignments.findUnique({
      where: { id: assignment_id },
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
            name: true
          }
        }
      }
    })

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      })
    }

    // Check authorization for teachers
    if (user.role === 'TEACHER' && assignment.teacher_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view submissions for this assignment'
      })
    }

    // Get all students in the class
    const studentsInClass = await prisma.users.findMany({
      where: {
        class_id: assignment.class_id,
        role: 'STUDENT',
        is_active: true
      },
      select: {
        id: true,
        full_name: true,
        nis: true
      },
      orderBy: {
        full_name: 'asc'
      }
    })

    // Get all submissions for this assignment
    const submissions = await prisma.submissions.findMany({
      where: {
        assignment_id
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
    })

    // Create a map of submissions by student_id
    const submissionMap = new Map(
      submissions.map(sub => [sub.student_id, sub])
    )

    // Combine students with their submissions (or null if not submitted)
    const result = studentsInClass.map(student => ({
      student,
      submission: submissionMap.get(student.id) || null,
      status: submissionMap.has(student.id) ? 'submitted' : 'not_submitted'
    }))

    return res.json({
      success: true,
      message: 'Submissions retrieved successfully',
      data: {
        assignment,
        submissions: result,
        stats: {
          total_students: studentsInClass.length,
          submitted: submissions.length,
          not_submitted: studentsInClass.length - submissions.length,
          graded: submissions.filter(s => s.score !== null).length,
          not_graded: submissions.filter(s => s.score === null).length
        }
      }
    })
  } catch (error) {
    console.error('Get submissions by assignment error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve submissions'
    })
  }
}
