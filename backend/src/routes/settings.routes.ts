import { Router } from 'express'
import * as settingsController from '../controllers/settings.controller'
import { authenticate } from '../middlewares/auth'

const router = Router()

/**
 * @route GET /api/settings/school
 * @access Private (authenticated)
 */
router.get('/school', authenticate, settingsController.getSchoolProfile)

/**
 * @route PUT /api/settings/school
 * @access Private (admin only)
 */
router.put('/school', authenticate, settingsController.updateSchoolProfile)

export default router
