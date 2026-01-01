import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { ApiError } from '../utils/ApiError'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const prisma = new PrismaClient()

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/assignments')
    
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

// Get all assignments
export const getAssignments = async (req: Request, res: Response) => {
  try {
    const { class_id, subject_id, teacher_id, is_published, limit = '100', page = '1' } = req.query
    const user = (req as any).user

    const pageNum = parseInt(page as string)
    const limitNum = parseInt(limit as string)
    const skip = (pageNum - 1) * limitNum

    const where: any = {}

    // If user is a teacher, only show their assignments
    if (user.role === 'TEACHER') {
      where.teacher_id = user.id
    }

    if (class_id) where.class_id = class_id as string
    if (subject_id) where.subject_id = subject_id as string
    if (teacher_id) where.teacher_id = teacher_id as string
    if (is_published !== undefined) where.is_published = is_published === 'true'

    const [assignments, total] = await Promise.all([
      prisma.assignments.findMany({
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
          _count: {
            select: {
              submissions: true
            }
          }
        },
        orderBy: {
          created_at: 'desc'
        },
        skip,
        take: limitNum
      }),
      prisma.assignments.count({ where })
    ])

    return res.json({
      success: true,
      message: 'Assignments retrieved successfully',
      data: assignments,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    })
  } catch (error) {
    console.error('Get assignments error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve assignments'
    })
  }
}

// Get assignment by ID
export const getAssignmentById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const assignment = await prisma.assignments.findUnique({
      where: { id },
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
        _count: {
          select: {
            submissions: true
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

    return res.json({
      success: true,
      message: 'Assignment retrieved successfully',
      data: assignment
    })
  } catch (error) {
    console.error('Get assignment error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve assignment'
    })
  }
}

// Create assignment
export const createAssignment = async (req: Request, res: Response) => {
  try {
    const { title, description, class_id, subject_id, deadline, allow_resubmit, max_score, is_published } = req.body
    const user = (req as any).user
    const file = req.file

    if (!title || !class_id || !subject_id || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Title, class_id, subject_id, and deadline are required'
      })
    }

    const assignmentData: any = {
      title,
      description: description || null,
      class_id,
      subject_id,
      teacher_id: user.id,
      deadline: new Date(deadline),
      allow_resubmit: allow_resubmit === 'true' || allow_resubmit === true,
      max_score: max_score ? parseInt(max_score) : 100,
      is_published: is_published === 'true' || is_published === true
    }

    if (file) {
      assignmentData.file_url = `/uploads/assignments/${file.filename}`
      assignmentData.file_name = file.originalname
    }

    const assignment = await prisma.assignments.create({
      data: assignmentData,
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
        }
      }
    })

    return res.status(201).json({
      success: true,
      message: 'Assignment created successfully',
      data: assignment
    })
  } catch (error) {
    console.error('Create assignment error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to create assignment'
    })
  }
}

// Update assignment
export const updateAssignment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { title, description, class_id, subject_id, deadline, allow_resubmit, max_score, is_published } = req.body
    const user = (req as any).user
    const file = req.file

    const existingAssignment = await prisma.assignments.findUnique({
      where: { id }
    })

    if (!existingAssignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      })
    }

    if (user.role === 'TEACHER' && existingAssignment.teacher_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this assignment'
      })
    }

    const updateData: any = {}

    if (title) updateData.title = title
    if (description !== undefined) updateData.description = description || null
    if (class_id) updateData.class_id = class_id
    if (subject_id) updateData.subject_id = subject_id
    if (deadline) updateData.deadline = new Date(deadline)
    if (allow_resubmit !== undefined) {
      updateData.allow_resubmit = allow_resubmit === 'true' || allow_resubmit === true
    }
    if (max_score) updateData.max_score = parseInt(max_score)
    if (is_published !== undefined) {
      updateData.is_published = is_published === 'true' || is_published === true
    }

    if (file) {
      if (existingAssignment.file_url) {
        const oldFilePath = path.join(__dirname, '../..', existingAssignment.file_url)
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath)
        }
      }

      updateData.file_url = `/uploads/assignments/${file.filename}`
      updateData.file_name = file.originalname
    }

    const assignment = await prisma.assignments.update({
      where: { id },
      data: updateData,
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
        }
      }
    })

    return res.json({
      success: true,
      message: 'Assignment updated successfully',
      data: assignment
    })
  } catch (error) {
    console.error('Update assignment error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to update assignment'
    })
  }
}

// Delete assignment
export const deleteAssignment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const user = (req as any).user

    const assignment = await prisma.assignments.findUnique({
      where: { id }
    })

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      })
    }

    if (user.role === 'TEACHER' && assignment.teacher_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this assignment'
      })
    }

    // Delete file if exists
    if (assignment.file_url) {
      const filePath = path.join(__dirname, '../..', assignment.file_url)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
    }

    await prisma.assignments.delete({
      where: { id }
    })

    return res.json({
      success: true,
      message: 'Assignment deleted successfully',
      data: null
    })
  } catch (error) {
    console.error('Delete assignment error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to delete assignment'
    })
  }
}
