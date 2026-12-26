import { createHash, randomBytes } from 'node:crypto';
import Session from '../models/Session.js';
import User from '../models/User.js';

export const SESSION_COOKIE = 'jobtrack.sid';
export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function cookieOptions(maxAge) {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge };
}

export async function startSession(res, user) {
  const token = randomBytes(32).toString('base64url');
  await Session.create({ tokenHash: hashToken(token), user: user._id, expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS) });
  res.cookie(SESSION_COOKIE, token, cookieOptions(SESSION_LIFETIME_MS));
}

export async function revokeRequestSession(req, res) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (token) await Session.deleteOne({ tokenHash: hashToken(token) });
  res.clearCookie(SESSION_COOKIE, cookieOptions(undefined));
}

export async function revokeUserSessions(userId) {
  await Session.deleteMany({ user: userId });
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) return res.status(401).json({ message: 'Authentication required' });
    const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
    if (!session) return res.status(401).json({ message: 'Session expired. Please sign in again.' });
    const user = await User.findById(session.user);
    if (!user || user.status !== 'active') {
      await Session.deleteOne({ _id: session._id });
      res.clearCookie(SESSION_COOKIE, cookieOptions(undefined));
      return res.status(401).json({ message: 'This account is unavailable. Please sign in again.' });
    }
    req.user = user;
    req.sessionRecord = session;
    next();
  } catch (error) { next(error); }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Administrator access required' });
  next();
}
