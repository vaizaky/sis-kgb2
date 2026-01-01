import { Router } from 'express'
import * as dashboardController from '../controllers/dashboard.controller'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'

const router = Router()

// All routes require authentication and ADMIN role
router.use(authenticate)
router.use(authorize('ADMIN'))

router.get('/classes', dashboardController.getClassDistribution)
router.get('/majors', dashboardController.getMajorDistribution)
router.get('/top-teachers', dashboardController.getTopTeachersByAssignments)

export default router
