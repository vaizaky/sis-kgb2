/**
 * Academic Routes
 * Routes untuk academic year management
 */

import { Router } from 'express';
import * as academicController from '../controllers/academic.controller';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/academic/years/active
 * @desc    Get active academic year
 * @access  Private (All roles)
 */
router.get('/years/active', academicController.getActiveAcademicYear);

/**
 * @route   GET /api/academic/years
 * @desc    Get all academic years
 * @access  Private (Admin, Teacher)
 */
router.get('/years', authorize('ADMIN', 'TEACHER'), academicController.getAcademicYears);

/**
 * @route   GET /api/academic/years/:id
 * @desc    Get academic year by ID
 * @access  Private (Admin, Teacher)
 */
router.get('/years/:id', authorize('ADMIN', 'TEACHER'), academicController.getAcademicYearById);

// Admin only routes
router.use(authorize('ADMIN'));

/**
 * @route   POST /api/academic/years
 * @desc    Create new academic year
 * @access  Private (Admin)
 */
router.post('/years', academicController.createAcademicYear);

/**
 * @route   PUT /api/academic/years/:id
 * @desc    Update academic year
 * @access  Private (Admin)
 */
router.put('/years/:id', academicController.updateAcademicYear);

/**
 * @route   DELETE /api/academic/years/:id
 * @desc    Delete academic year
 * @access  Private (Admin)
 */
router.delete('/years/:id', academicController.deleteAcademicYear);

/**
 * @route   POST /api/academic/years/:id/activate
 * @desc    Set academic year as active
 * @access  Private (Admin)
 */
router.post('/years/:id/activate', academicController.activateAcademicYear);

export default router;
