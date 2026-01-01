/**
 * Class Routes
 * Routes untuk class (kelas) management
 */

import { Router } from 'express';
import * as classController from '../controllers/class.controller';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/classes
 * @desc    Get all classes
 * @access  Private (All roles)
 */
router.get('/', classController.getClasses);

/**
 * @route   GET /api/classes/:id
 * @desc    Get class by ID
 * @access  Private (All roles)
 */
router.get('/:id', classController.getClassById);

// Admin only routes
router.use(authorize('ADMIN'));

/**
 * @route   POST /api/classes
 * @desc    Create new class
 * @access  Private (Admin)
 */
router.post('/', classController.createClass);

/**
 * @route   PUT /api/classes/:id
 * @desc    Update class
 * @access  Private (Admin)
 */
router.put('/:id', classController.updateClass);

/**
 * @route   DELETE /api/classes/:id
 * @desc    Delete class
 * @access  Private (Admin)
 */
router.delete('/:id', classController.deleteClass);

export default router;
