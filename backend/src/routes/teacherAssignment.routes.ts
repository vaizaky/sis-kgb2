import { Router } from 'express';
import {
  getTeacherAssignments,
  getTeacherAssignmentById,
  createTeacherAssignment,
  updateTeacherAssignment,
  deleteTeacherAssignment
} from '../controllers/teacherAssignment.controller';
import { authenticate } from '../middlewares/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getTeacherAssignments);
router.get('/:id', getTeacherAssignmentById);
router.post('/', createTeacherAssignment);
router.put('/:id', updateTeacherAssignment);
router.delete('/:id', deleteTeacherAssignment);

export default router;
