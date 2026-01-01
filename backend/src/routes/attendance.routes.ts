import { Router } from 'express';
import {
  getAttendances,
  bulkUpsertAttendances,
  getAttendanceRecap,
  deleteAttendance
} from '../controllers/attendance.controller';
import { authenticate } from '../middlewares/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get attendances with filters
router.get('/', getAttendances);

// Get attendance recap/summary
router.get('/recap', getAttendanceRecap);

// Bulk create/update attendances
router.post('/bulk', bulkUpsertAttendances);

// Delete attendance
router.delete('/:id', deleteAttendance);

export default router;
