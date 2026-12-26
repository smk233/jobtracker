import { Router } from 'express';
import { getPreferences, updatePreferences } from '../controllers/preferencesController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.route('/').get(getPreferences).put(updatePreferences).patch(updatePreferences);
export default router;
