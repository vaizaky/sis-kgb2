/**
 * User Routes
 * Routes untuk user management (Admin only)
 */

import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import * as importController from '../controllers/userImport.controller';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';
import multer from 'multer';
import { config } from '../config/env';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.upload.maxFileSize }
});

// Semua routes memerlukan authentication
router.use(authenticate);

/**
 * @route   GET /api/users
 * @desc    Get all users dengan pagination & filter
 * @access  Private (Admin, Teacher - untuk melihat siswa)
 */
router.get('/', authorize('ADMIN', 'TEACHER'), userController.getUsers);

/**
 * Export/Import Routes - Admin only
 */
router.get('/export/teachers', authorize('ADMIN'), importController.exportTeachers);
// Export students allowed for ADMIN (all), TEACHER (their classes) and STUDENT (own data)
router.get('/export/students', authorize('ADMIN', 'TEACHER', 'STUDENT'), importController.exportStudents);
// Templates available to ADMIN and TEACHER
router.get('/template/teachers', authorize('ADMIN', 'TEACHER'), importController.downloadTeacherTemplate);
router.get('/template/students', authorize('ADMIN', 'TEACHER'), importController.downloadStudentTemplate);
router.post('/import/teachers', authorize('ADMIN'), upload.single('file'), importController.importTeachers);
// Import students allowed for ADMIN and TEACHER (teacher limited to their classes)
router.post('/import/students', authorize('ADMIN', 'TEACHER'), upload.single('file'), importController.importStudents);

/**
 * @route   GET /api/users/stats
 * @desc    Get user statistics
 * @access  Private (Admin)
 */
router.get('/stats', authorize('ADMIN'), userController.getUserStats);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Private (Admin or own profile)
 */
router.get('/:id', authorize('ADMIN', 'TEACHER', 'STUDENT'), userController.getUserById);

/**
 * @route   POST /api/users
 * @desc    Create new user
 * @access  Private (Admin)
 */
router.post('/', authorize('ADMIN'), userController.createUser);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user
 * @access  Private (Admin or own profile)
 */
router.put('/:id', authorize('ADMIN', 'TEACHER', 'STUDENT'), userController.updateUser);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user
 * @access  Private (Admin)
 */
router.delete('/:id', authorize('ADMIN'), userController.deleteUser);

export default router;
