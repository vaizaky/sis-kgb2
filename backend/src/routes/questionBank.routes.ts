import { Router } from 'express'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'
import { asyncHandler } from '../middlewares/asyncHandler'
import {
  getQuestionBank,
  getQuestionBankById,
  deleteQuestionBank,
  updateQuestionBank
} from '../controllers/questionBank.controller'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Get all questions from bank (with filters)
router.get('/', authorize('TEACHER', 'ADMIN'), asyncHandler(getQuestionBank))

// Get question by ID
router.get('/:id', authorize('TEACHER', 'ADMIN'), asyncHandler(getQuestionBankById))

// Update question
router.put('/:id', authorize('TEACHER', 'ADMIN'), asyncHandler(updateQuestionBank))

// Delete question
router.delete('/:id', authorize('TEACHER', 'ADMIN'), asyncHandler(deleteQuestionBank))

export default router
