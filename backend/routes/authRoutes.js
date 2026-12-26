import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { authController } from '../controllers/authController.js';

export function createAuthRouter(options) {
  const router = Router();
  const controller = authController(options);
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth, controller.current);
  router.patch('/profile', requireAuth, controller.updateProfile);
  router.post('/change-password', requireAuth, controller.changePassword);
  router.post('/forgot-password', controller.forgotPassword);
  router.post('/reset-password', controller.resetPassword);
  return router;
}
