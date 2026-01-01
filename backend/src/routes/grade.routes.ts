import { Router } from 'express'
import * as gradeController from '../controllers/grade.controller'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'
import { asyncHandler } from '../middlewares/asyncHandler'

const router = Router()

// All routes require authentication
router.use(authenticate)

// GRADE COMPONENTS
router.get(
  '/components',
  authorize('ADMIN', 'TEACHER'),
  asyncHandler(gradeController.getGradeComponents)
)

// STUDENT GRADES (Input Nilai per Komponen)
router.get(
  '/student-grades',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  asyncHandler(gradeController.getStudentGrades)
)

router.post(
  '/student-grades',
  authorize('ADMIN', 'TEACHER'),
  asyncHandler(gradeController.createOrUpdateStudentGrade)
)

router.post(
  '/student-grades/bulk',
  authorize('ADMIN', 'TEACHER'),
  asyncHandler(gradeController.bulkCreateOrUpdateStudentGrades)
)

// REPORT GRADES (Nilai Raport)
router.post(
  '/report-grades/generate',
  authorize('ADMIN', 'TEACHER'),
  asyncHandler(gradeController.generateReportGrades)
)

router.get(
  '/report-grades',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  asyncHandler(gradeController.getReportGrades)
)

router.put(
  '/report-grades/:id',
  authorize('ADMIN', 'TEACHER'),
  asyncHandler(gradeController.updateReportGrade)
)

// REPORT CARD (Full Report)
router.get(
  '/report-card',
  authorize('ADMIN', 'TEACHER', 'STUDENT'),
  asyncHandler(gradeController.getStudentReportCard)
)

export default router
