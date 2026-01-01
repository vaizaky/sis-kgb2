import { Router } from 'express'
import { Role } from '@prisma/client'
import { authenticate } from '../middlewares/auth'
import { authorize } from '../middlewares/authorize'
import {
  getMaterials,
  getMaterialById,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  upload
} from '../controllers/material.controller'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Get all materials
router.get('/', getMaterials)

// Get material by ID
router.get('/:id', getMaterialById)

// Create material (Teacher and Admin only)
router.post(
  '/',
  authorize(Role.TEACHER, Role.ADMIN),
  upload.single('file'),
  createMaterial
)

// Update material (Teacher and Admin only)
router.put(
  '/:id',
  authorize(Role.TEACHER, Role.ADMIN),
  upload.single('file'),
  updateMaterial
)

// Delete material (Teacher and Admin only)
router.delete(
  '/:id',
  authorize(Role.TEACHER, Role.ADMIN),
  deleteMaterial
)

export default router
