/**
 * Major Routes
 * Routes untuk major (jurusan) management
 */

import { Router } from 'express';
import * as majorController from '../controllers/major.controller';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/majors
 * @desc    Get all majors
 * @access  Private (All roles)
 */
router.get('/', majorController.getMajors);

/**
 * @route   GET /api/majors/:id
 * @desc    Get major by ID
 * @access  Private (All roles)
 */
router.get('/:id', majorController.getMajorById);

// Admin only routes
router.use(authorize('ADMIN'));

/**
 * @route   POST /api/majors
 * @desc    Create new major
 * @access  Private (Admin)
 */
router.post('/', majorController.createMajor);

/**
 * @route   PUT /api/majors/:id
 * @desc    Update major
 * @access  Private (Admin)
 */
router.put('/:id', majorController.updateMajor);

/**
 * @route   DELETE /api/majors/:id
 * @desc    Delete major
 * @access  Private (Admin)
 */
router.delete('/:id', majorController.deleteMajor);

export default router;
