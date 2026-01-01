import { Router } from 'express'
import * as seedController from '../controllers/seed.controller'
import { asyncHandler } from '../middlewares/asyncHandler'

const router = Router()

// Seed grade components (no auth required for seeding)
router.post('/grade-components', asyncHandler(seedController.seedGradeComponents))

export default router
