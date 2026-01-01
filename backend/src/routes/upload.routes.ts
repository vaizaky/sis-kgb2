import { Router, Request, Response } from 'express'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'
import { uploadQuestionImage, uploadQuestionVideo } from '../config/upload'
import { ApiResponseHelper } from '../utils/ApiResponse'
import { ApiError } from '../utils/ApiError'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Configure multer for general file upload (photos, documents)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/profiles')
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

const uploadProfile = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)
    
    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('Only .png, .jpg and .jpeg format allowed!'))
    }
  }
})

// Configure multer for documents (PDF, images)
const storageDoc = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/documents')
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

const uploadDocument = multer({
  storage: storageDoc,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype === 'application/pdf'
    
    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('Only .png, .jpg, .jpeg and .pdf format allowed!'))
    }
  }
})

/**
 * Upload profile photo
 * Max 2MB, jpg/jpeg/png only
 */
router.post(
  '/',
  uploadProfile.single('file'),
  (req: Request, res: Response) => {
    try {
      if (!req.file) {
        throw new ApiError(400, 'No file uploaded')
      }

      const fileUrl = `/uploads/profiles/${req.file.filename}`

      return ApiResponseHelper.success(res, {
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size
      }, 'File uploaded successfully')
    } catch (error) {
      console.error('Upload file error:', error)
      if (error instanceof ApiError) throw error
      throw new ApiError(500, 'Failed to upload file')
    }
  }
)

/**
 * Upload document (ijazah, KK, KTP, etc)
 * Max 5MB, jpg/jpeg/png/pdf
 */
router.post(
  '/document',
  uploadDocument.single('file'),
  (req: Request, res: Response) => {
    try {
      if (!req.file) {
        throw new ApiError(400, 'No file uploaded')
      }

      const fileUrl = `/uploads/documents/${req.file.filename}`

      return ApiResponseHelper.success(res, {
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        type: req.file.mimetype
      }, 'Document uploaded successfully')
    } catch (error) {
      console.error('Upload document error:', error)
      if (error instanceof ApiError) throw error
      throw new ApiError(500, 'Failed to upload document')
    }
  }
)

/**
 * Upload question image
 * Max 2MB
 */
router.post(
  '/question-image',
  authorize('TEACHER', 'ADMIN'),
  uploadQuestionImage.single('image'),
  (req: Request, res: Response) => {
    try {
      if (!req.file) {
        throw new ApiError(400, 'No image file uploaded')
      }

      const imageUrl = `/uploads/questions/${req.file.filename}`

      return ApiResponseHelper.success(res, {
        url: imageUrl,
        filename: req.file.filename,
        size: req.file.size
      }, 'Image uploaded successfully')
    } catch (error) {
      console.error('Upload image error:', error)
      if (error instanceof ApiError) throw error
      throw new ApiError(500, 'Failed to upload image')
    }
  }
)

/**
 * Upload question video
 * Max 15MB
 */
router.post(
  '/question-video',
  authorize('TEACHER', 'ADMIN'),
  uploadQuestionVideo.single('video'),
  (req: Request, res: Response) => {
    try {
      if (!req.file) {
        throw new ApiError(400, 'No video file uploaded')
      }

      const videoUrl = `/uploads/questions/videos/${req.file.filename}`

      return ApiResponseHelper.success(res, {
        url: videoUrl,
        filename: req.file.filename,
        size: req.file.size
      }, 'Video uploaded successfully')
    } catch (error) {
      console.error('Upload video error:', error)
      if (error instanceof ApiError) throw error
      throw new ApiError(500, 'Failed to upload video')
    }
  }
)

export default router
