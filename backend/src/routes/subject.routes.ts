/**
 * Subject Routes
 * Routes untuk subject (mata pelajaran) management
 */

import { Router } from 'express';
import * as subjectController from '../controllers/subject.controller';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/subjects
 * @desc    Get all subjects
 * @access  Private (All roles)
 */
router.get('/', subjectController.getSubjects);

/**
 * @route   GET /api/subjects/:id
 * @desc    Get subject by ID
 * @access  Private (All roles)
 */
router.get('/:id', subjectController.getSubjectById);

// Admin only routes
router.use(authorize('ADMIN'));

/**
 * @route   POST /api/subjects
 * @desc    Create new subject
 * @access  Private (Admin)
 */
router.post('/', subjectController.createSubject);

/**
 * @route   PUT /api/subjects/:id
 * @desc    Update subject
 * @access  Private (Admin)
 */
router.put('/:id', subjectController.updateSubject);

/**
 * @route   DELETE /api/subjects/:id
 * @desc    Delete subject
 * @access  Private (Admin)
 */
router.delete('/:id', subjectController.deleteSubject);

export default router;
