import { Router } from 'express'
import { Role } from '@prisma/client'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'
import {
  getSubmissions,
  getSubmissionById,
  submitAssignment,
  gradeSubmission,
  deleteSubmission,
  getSubmissionsByAssignment,
  upload
} from '../controllers/submission.controller'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Get all submissions (filtered by role)
router.get('/', getSubmissions)

// Get submissions by assignment ID (for teachers)
router.get(
  '/assignment/:assignment_id',
  authorize(Role.TEACHER, Role.ADMIN),
  getSubmissionsByAssignment
)

// Get submission by ID
router.get('/:id', getSubmissionById)

// Submit assignment (Student only)
router.post(
  '/',
  authorize(Role.STUDENT),
  upload.single('file'),
  submitAssignment
)

// Grade submission (Teacher and Admin only)
router.put(
  '/:id/grade',
  authorize(Role.TEACHER, Role.ADMIN),
  gradeSubmission
)

// Delete submission
router.delete('/:id', deleteSubmission)

export default router
