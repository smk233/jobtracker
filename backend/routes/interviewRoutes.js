import { Router } from 'express';
import { createInterview, deleteInterview, listInterviews, updateInterview } from '../controllers/interviewController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.route('/').get(listInterviews).post(createInterview);
router.route('/:id').put(updateInterview).patch(updateInterview).delete(deleteInterview);
export default router;
