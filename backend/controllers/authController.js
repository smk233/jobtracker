import { randomBytes } from 'node:crypto';
import User from '../models/User.js';
import { hashPassword, verifyPassword } from '../services/passwords.js';
import { revokeRequestSession, revokeUserSessions, startSession } from '../middleware/auth.js';

const publicUser = (user) => ({ id: user._id, fullName: user.fullName, email: user.email, role: user.role, status: user.status, createdAt: user.createdAt });
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const genericResetMessage = 'If an account exists for that email, password reset instructions will be sent.';

export function authController({ mailer, clientUrl = process.env.CLIENT_URL || 'http://localhost:5173' } = {}) {
  return {
    async register(req, res, next) {
      try {
        const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = req.body?.password;
        if (!fullName || fullName.length > 120 || !emailPattern.test(email) || typeof password !== 'string' || password.length < 8 || password.length > 128) {
          return res.status(400).json({ message: 'Enter a name, valid email, and password of 8 to 128 characters.' });
        }
        const user = await User.create({ fullName, email, passwordHash: await hashPassword(password), role: 'user' });
        await startSession(res, user);
        return res.status(201).json({ user: publicUser(user) });
      } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' });
        next(error);
      }
    },
    async login(req, res, next) {
      try {
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = req.body?.password;
        const user = email && typeof password === 'string' ? await User.findOne({ email }).select('+passwordHash') : null;
        if (!user || !(await verifyPassword(password, user.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
        if (user.status !== 'active') return res.status(403).json({ message: 'This account is suspended.' });
        await startSession(res, user);
        return res.json({ user: publicUser(user) });
      } catch (error) { next(error); }
    },
    async logout(req, res, next) {
      try { await revokeRequestSession(req, res); return res.status(204).end(); }
      catch (error) { next(error); }
    },
    async current(req, res) { return res.json({ user: publicUser(req.user) }); },
    async updateProfile(req, res, next) {
      try {
        const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        if (!fullName || fullName.length > 120 || !emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid name and email address.' });
        req.user.fullName = fullName;
        req.user.email = email;
        await req.user.save();
        return res.json({ user: publicUser(req.user) });
      } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' });
        next(error);
      }
    },
    async changePassword(req, res, next) {
      try {
        const currentPassword = req.body?.currentPassword;
        const newPassword = req.body?.newPassword;
        if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) return res.status(400).json({ message: 'Enter your current password and a new password of 8 to 128 characters.' });
        const user = await User.findById(req.user._id).select('+passwordHash');
        if (!(await verifyPassword(currentPassword, user.passwordHash))) return res.status(401).json({ message: 'Current password is incorrect.' });
        user.passwordHash = await hashPassword(newPassword);
        await user.save();
        await revokeUserSessions(user._id);
        await startSession(res, user);
        return res.json({ user: publicUser(user) });
      } catch (error) { next(error); }
    },
    async forgotPassword(req, res, next) {
      try {
        if (!mailer) return res.status(503).json({ message: 'Password recovery email is not configured.' });
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        if (emailPattern.test(email)) {
          const user = await User.findOne({ email, status: 'active' });
          if (user) {
            const token = randomBytes(32).toString('base64url');
            user.resetTokenHash = await hashPassword(token);
            user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
            await user.save();
            try { await mailer.sendPasswordReset({ to: user.email, url: `${clientUrl.replace(/\/$/, '')}/reset-password/${token}` }); }
            catch (error) {
              user.resetTokenHash = undefined; user.resetTokenExpiresAt = undefined; await user.save();
              throw error;
            }
          }
        }
        return res.json({ message: genericResetMessage });
      } catch (error) { next(error); }
    },
    async resetPassword(req, res, next) {
      try {
        const token = typeof req.body?.token === 'string' ? req.body.token : '';
        const password = req.body?.password;
        if (!token || typeof password !== 'string' || password.length < 8 || password.length > 128) return res.status(400).json({ message: 'A valid reset token and password of 8 to 128 characters are required.' });
        const candidates = await User.find({ resetTokenExpiresAt: { $gt: new Date() } }).select('+resetTokenHash');
        let user;
        for (const candidate of candidates) {
          if (await verifyPassword(token, candidate.resetTokenHash)) { user = candidate; break; }
        }
        if (!user) return res.status(400).json({ message: 'This reset link is invalid or expired.' });
        user.passwordHash = await hashPassword(password);
        user.resetTokenHash = undefined;
        user.resetTokenExpiresAt = undefined;
        await user.save();
        await revokeUserSessions(user._id);
        return res.json({ message: 'Password reset. Sign in with your new password.' });
      } catch (error) { next(error); }
    }
  };
}
