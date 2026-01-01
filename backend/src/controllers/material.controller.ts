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
    const uploadDir = path.join(__dirname, '../../uploads/materials')
    
    // Create directory if it doesn't exist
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

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = [
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/jpg'
  ]

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Invalid file type. Only PDF, PPT, DOCX, and images are allowed.'))
  }
}

export const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
})

// Get all materials (with filters)
export const getMaterials = async (req: Request, res: Response) => {
  try {
    const { class_id, subject_id, teacher_id, is_published, limit = '100', page = '1' } = req.query
    const user = (req as any).user

    const pageNum = parseInt(page as string)
    const limitNum = parseInt(limit as string)
    const skip = (pageNum - 1) * limitNum

    const where: any = {}

    // If user is a teacher, only show their materials
    if (user.role === 'TEACHER') {
      where.teacher_id = user.id
    }

    if (class_id) where.class_id = class_id as string
    if (subject_id) where.subject_id = subject_id as string
    if (teacher_id) where.teacher_id = teacher_id as string
    if (is_published !== undefined) where.is_published = is_published === 'true'

    const [materials, total] = await Promise.all([
      prisma.materials.findMany({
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
          }
        },
        orderBy: {
          created_at: 'desc'
        },
        skip,
        take: limitNum
      }),
      prisma.materials.count({ where })
    ])

    return res.json({
      success: true,
      message: 'Materials retrieved successfully',
      data: materials,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    })
  } catch (error) {
    console.error('Get materials error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve materials'
    })
  }
}

// Get material by ID
export const getMaterialById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const material = await prisma.materials.findUnique({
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
        }
      }
    })

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      })
    }

    return res.json({
      success: true,
      message: 'Material retrieved successfully',
      data: material
    })
  } catch (error) {
    console.error('Get material error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve material'
    })
  }
}

// Create material
export const createMaterial = async (req: Request, res: Response) => {
  try {
    const { title, description, content, class_id, subject_id, is_published } = req.body
    const user = (req as any).user
    const file = req.file

    if (!title || !class_id || !subject_id) {
      return res.status(400).json({
        success: false,
        message: 'Title, class_id, and subject_id are required'
      })
    }

    // Verify class exists
    const classExists = await prisma.classes.findUnique({
      where: { id: class_id }
    })

    if (!classExists) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      })
    }

    // Verify subject exists
    const subjectExists = await prisma.subjects.findUnique({
      where: { id: subject_id }
    })

    if (!subjectExists) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      })
    }

    const materialData: any = {
      title,
      description: description || null,
      content: content || null,
      class_id,
      subject_id,
      teacher_id: user.id,
      is_published: is_published === 'true' || is_published === true
    }

    if (file) {
      materialData.file_url = `/uploads/materials/${file.filename}`
      materialData.file_name = file.originalname
      materialData.file_size = file.size
      materialData.file_type = file.mimetype
    }

    const material = await prisma.materials.create({
      data: materialData,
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
      message: 'Material created successfully',
      data: material
    })
  } catch (error) {
    console.error('Create material error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to create material'
    })
  }
}

// Update material
export const updateMaterial = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { title, description, content, class_id, subject_id, is_published } = req.body
    const user = (req as any).user
    const file = req.file

    // Check if material exists
    const existingMaterial = await prisma.materials.findUnique({
      where: { id }
    })

    if (!existingMaterial) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      })
    }

    // Check if user is the owner (for teachers)
    if (user.role === 'TEACHER' && existingMaterial.teacher_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this material'
      })
    }

    const updateData: any = {}

    if (title) updateData.title = title
    if (description !== undefined) updateData.description = description || null
    if (content !== undefined) updateData.content = content || null
    if (class_id) updateData.class_id = class_id
    if (subject_id) updateData.subject_id = subject_id
    if (is_published !== undefined) {
      updateData.is_published = is_published === 'true' || is_published === true
    }

    if (file) {
      // Delete old file if exists
      if (existingMaterial.file_url) {
        const oldFilePath = path.join(__dirname, '../..', existingMaterial.file_url)
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath)
        }
      }

      updateData.file_url = `/uploads/materials/${file.filename}`
      updateData.file_name = file.originalname
      updateData.file_size = file.size
      updateData.file_type = file.mimetype
    }

    const material = await prisma.materials.update({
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
      message: 'Material updated successfully',
      data: material
    })
  } catch (error) {
    console.error('Update material error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to update material'
    })
  }
}

// Delete material
export const deleteMaterial = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const user = (req as any).user

    const material = await prisma.materials.findUnique({
      where: { id }
    })

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      })
    }

    // Check if user is the owner (for teachers)
    if (user.role === 'TEACHER' && material.teacher_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this material'
      })
    }

    // Delete file if exists
    if (material.file_url) {
      const filePath = path.join(__dirname, '../..', material.file_url)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
    }

    await prisma.materials.delete({
      where: { id }
    })

    return res.json({
      success: true,
      message: 'Material deleted successfully',
      data: null
    })
  } catch (error) {
    console.error('Delete material error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to delete material'
    })
  }
}
