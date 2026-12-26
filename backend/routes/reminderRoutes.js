import { Router } from 'express';
import { createReminder, deleteReminder, listReminders, updateReminder } from '../controllers/reminderController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.route('/').get(listReminders).post(createReminder);
router.route('/:id').put(updateReminder).patch(updateReminder).delete(deleteReminder);
export default router;
