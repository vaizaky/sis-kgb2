import { Router } from 'express'
import * as homeroomController from '../controllers/homeroom.controller'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'
import { asyncHandler } from '../middlewares/asyncHandler'

const router = Router()

router.use(authenticate)

// Only teachers (wali kelas) and admin can manage homeroom permissions
router.get('/exam-permissions', authorize('ADMIN', 'TEACHER'), homeroomController.getExamPermissions)
router.post('/exam-permissions', authorize('ADMIN', 'TEACHER'), homeroomController.setExamPermissions)

export default router
