import { Router } from 'express'
import { Role } from '@prisma/client'
import { asyncHandler } from '../middlewares/asyncHandler'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'
import * as examController from '../controllers/exam.controller'
import * as examGradingController from '../controllers/examGrading.controller'
import * as examIntegrationController from '../controllers/examIntegration.controller'

const router = Router()

// ============================================
// EXAM MANAGEMENT (GURU & ADMIN)
// ============================================

// Get all exams
router.get(
  '/',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examController.getExams)
)

// Get available exams for student (must be before /:id)
router.get(
  '/student/available',
  authenticate,
  authorize(Role.STUDENT),
  asyncHandler(examController.getAvailableExams)
)

// Get exam by ID
router.get(
  '/:id',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examController.getExamById)
)

// Create exam
router.post(
  '/',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.createExam)
)

// Update exam
router.put(
  '/:id',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.updateExam)
)

// Delete exam
router.delete(
  '/:id',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.deleteExam)
)

// Publish/Unpublish exam
router.patch(
  '/:id/publish',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.togglePublishExam)
)

// Get available classes for copying exam
router.get(
  '/:id/available-classes',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.getAvailableClassesForCopy)
)

// Copy exam to other classes
router.post(
  '/:id/copy',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.copyExamToClasses)
)

// ============================================
// QUESTION MANAGEMENT (GURU)
// ============================================

// Add question to exam
router.post(
  '/:id/questions',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.addQuestion)
)

// Update question
router.put(
  '/:id/questions/:question_id',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.updateQuestion)
)

// Delete question
router.delete(
  '/:id/questions/:question_id',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.deleteQuestion)
)

// Bulk add questions
router.post(
  '/:id/questions/bulk',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examController.bulkAddQuestions)
)

// ============================================
// EXAM TAKING (SISWA)
// ============================================

// Start exam (check eligibility and get questions)
router.get(
  '/:id/start',
  authenticate,
  authorize(Role.STUDENT),
  asyncHandler(examController.startExam)
)

// Submit or auto-save exam answers
router.post(
  '/:id/answers',
  authenticate,
  authorize(Role.STUDENT),
  asyncHandler(examController.submitExamAnswers)
)

// Get exam result
router.get(
  '/:id/result',
  authenticate,
  authorize(Role.STUDENT),
  asyncHandler(examController.getExamResult)
)

// ============================================
// EXAM GRADING (GURU)
// ============================================

// Get all submissions for an exam
router.get(
  '/:id/submissions',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examGradingController.getExamSubmissions)
)

// Get student submission detail
router.get(
  '/:id/submissions/:student_id',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examGradingController.getStudentSubmission)
)

// Grade essay questions manually
router.post(
  '/:id/submissions/:student_id/grade-essay',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examGradingController.gradeEssayQuestions)
)

// Re-grade exam
router.post(
  '/:id/regrade',
  authenticate,
  authorize(Role.TEACHER),
  asyncHandler(examGradingController.regradeExam)
)

// ============================================
// EXAM STATISTICS & ANALYSIS (GURU)
// ============================================

// Get exam statistics
router.get(
  '/:id/statistics',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examGradingController.getExamStatistics)
)

// Get question analysis
router.get(
  '/:id/analysis',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examGradingController.getQuestionAnalysis)
)

// Get student exam history
router.get(
  '/student/:student_id/history',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN, Role.STUDENT),
  asyncHandler(examGradingController.getStudentExamHistory)
)

// ============================================
// EXAM TO GRADE INTEGRATION (GURU)
// ============================================

// Integrate exam scores to student_grades
router.post(
  '/:id/integrate',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examIntegrationController.integrateExamToGrades)
)

// Get integration status
router.get(
  '/:id/integration-status',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examIntegrationController.getExamIntegrationStatus)
)

// Bulk integrate multiple exams
router.post(
  '/bulk-integrate',
  authenticate,
  authorize(Role.TEACHER, Role.ADMIN),
  asyncHandler(examIntegrationController.bulkIntegrateExams)
)

export default router
