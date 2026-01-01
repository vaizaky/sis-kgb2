import multer from 'multer'
import path from 'path'
import fs from 'fs'

// Ensure upload directories exist
const uploadDirs = {
  questions: path.join(__dirname, '../../uploads/questions'),
  videos: path.join(__dirname, '../../uploads/questions/videos')
}

Object.values(uploadDirs).forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
})

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.mimetype.startsWith('video/')) {
      cb(null, uploadDirs.videos)
    } else {
      cb(null, uploadDirs.questions)
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
  }
})

// File filter
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Allowed image types
  const imageTypes = /jpeg|jpg|png|gif/
  // Allowed video types
  const videoTypes = /mp4|avi|mov|wmv/
  
  const extname = path.extname(file.originalname).toLowerCase()
  const mimetype = file.mimetype
  
  if (mimetype.startsWith('image/') && imageTypes.test(extname.slice(1))) {
    cb(null, true)
  } else if (mimetype.startsWith('video/') && videoTypes.test(extname.slice(1))) {
    cb(null, true)
  } else {
    cb(new Error('Only images (jpg, png, gif) and videos (mp4, avi, mov, wmv) are allowed!'))
  }
}

// Upload configuration
export const uploadQuestionMedia = multer({
  storage: storage,
  limits: {
    fileSize: 15 * 1024 * 1024 // 15MB max (untuk video)
  },
  fileFilter: fileFilter
})

// Separate upload for images only (2MB limit)
export const uploadQuestionImage = multer({
  storage: storage,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB max
  },
  fileFilter: (req, file, cb) => {
    const imageTypes = /jpeg|jpg|png|gif/
    const extname = path.extname(file.originalname).toLowerCase()
    const mimetype = file.mimetype
    
    if (mimetype.startsWith('image/') && imageTypes.test(extname.slice(1))) {
      cb(null, true)
    } else {
      cb(new Error('Only images (jpg, png, gif) are allowed!'))
    }
  }
})

// Separate upload for videos only (15MB limit)
export const uploadQuestionVideo = multer({
  storage: storage,
  limits: {
    fileSize: 15 * 1024 * 1024 // 15MB max
  },
  fileFilter: (req, file, cb) => {
    const videoTypes = /mp4|avi|mov|wmv/
    const extname = path.extname(file.originalname).toLowerCase()
    const mimetype = file.mimetype
    
    if (mimetype.startsWith('video/') && videoTypes.test(extname.slice(1))) {
      cb(null, true)
    } else {
      cb(new Error('Only videos (mp4, avi, mov, wmv) are allowed!'))
    }
  }
})
