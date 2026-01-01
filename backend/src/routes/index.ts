/**
 * Main Routes Index
 * Centralized routing untuk semua API endpoints
 */

import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import academicRoutes from './academic.routes';
import majorRoutes from './major.routes';
import subjectRoutes from './subject.routes';
import classRoutes from './class.routes';
import teacherAssignmentRoutes from './teacherAssignment.routes';
import attendanceRoutes from './attendance.routes';
import gradeRoutes from './grade.routes';
import seedRoutes from './seed.routes';
import materialRoutes from './material.routes';
import assignmentRoutes from './assignment.routes';
import submissionRoutes from './submission.routes';
import examRoutes from './exam.routes';
import questionBankRoutes from './questionBank.routes';
import uploadRoutes from './upload.routes';
import dashboardRoutes from './dashboard.routes';
import homeroomRoutes from './homeroom.routes';
import settingsRoutes from './settings.routes';

const router = Router();

/**
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString()
  });
});

/**
 * Mount routes
 */
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/academic', academicRoutes);
router.use('/majors', majorRoutes);
router.use('/subjects', subjectRoutes);
router.use('/classes', classRoutes);
router.use('/teacher-assignments', teacherAssignmentRoutes);
router.use('/attendances', attendanceRoutes);
router.use('/grades', gradeRoutes);
router.use('/seed', seedRoutes);
router.use('/materials', materialRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/submissions', submissionRoutes);
router.use('/exams', examRoutes);
router.use('/question-bank', questionBankRoutes);
router.use('/upload', uploadRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/homeroom', homeroomRoutes);
router.use('/settings', settingsRoutes);

// TODO: Tambahkan routes lainnya di sini
// dst...

export default router;
