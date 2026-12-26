import { Router } from 'express';
import { createJob, deleteJob, getJob, getJobStats, listJobs, updateJob } from '../controllers/jobController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/stats', getJobStats);
router.route('/').get(listJobs).post(createJob);
router.route('/:id').get(getJob).put(updateJob).patch(updateJob).delete(deleteJob);
export default router;
