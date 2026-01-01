import { Router } from 'express'
import { Role } from '@prisma/client'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'
import {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  upload
} from '../controllers/assignment.controller'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Get all assignments
router.get('/', getAssignments)

// Get assignment by ID
router.get('/:id', getAssignmentById)

// Create assignment (Teacher and Admin only)
router.post(
  '/',
  authorize(Role.TEACHER, Role.ADMIN),
  upload.single('file'),
  createAssignment
)

// Update assignment (Teacher and Admin only)
router.put(
  '/:id',
  authorize(Role.TEACHER, Role.ADMIN),
  upload.single('file'),
  updateAssignment
)

// Delete assignment (Teacher and Admin only)
router.delete(
  '/:id',
  authorize(Role.TEACHER, Role.ADMIN),
  deleteAssignment
)

export default router
