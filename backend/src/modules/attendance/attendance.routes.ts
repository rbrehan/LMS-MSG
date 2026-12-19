
import { Router } from 'express';

import {
  getAttendanceController,
  createAttendanceController,
  updateAttendanceController,
  deleteAttendanceController,
} from './attendance.controller';

// Use the same authentication middleware as the existing students routes.
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

router.get('/', getAttendanceController);
router.post('/', createAttendanceController);
router.put('/:id', updateAttendanceController);
router.delete('/:id', deleteAttendanceController);

export default router;
