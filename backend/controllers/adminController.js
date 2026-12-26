import mongoose from 'mongoose';
import Job from '../models/Job.js';
import User from '../models/User.js';

const validId = (id) => mongoose.isValidObjectId(id);
const escaped = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listUsers(req, res, next) {
  try {
    const filter = {};
    if (req.query.status && ['active', 'suspended'].includes(req.query.status)) filter.status = req.query.status;
    if (req.query.search?.trim()) {
      const search = escaped(req.query.search.trim().slice(0, 100));
      filter.$or = [{ fullName: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    }
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const [users, total] = await Promise.all([
      User.find(filter).select('fullName email role status createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments()
    ]);
    const ids = users.map((user) => user._id);
    const grouped = ids.length ? await Job.aggregate([{ $match: { owner: { $in: ids } } }, { $group: { _id: '$owner', count: { $sum: 1 } } }]) : [];
    const counts = new Map(grouped.map(({ _id, count }) => [String(_id), count]));
    return res.json({
      users: users.map(({ _id, fullName, email, role, status, createdAt }) => ({ id: _id, fullName, email, role, status, createdAt, applicationCount: counts.get(String(_id)) || 0 })),
      total, page, limit, pages: Math.ceil(total / limit),
      summary: {
        total: await User.countDocuments(),
        active: await User.countDocuments({ status: 'active' }),
        suspended: await User.countDocuments({ status: 'suspended' })
      }
    });
  } catch (error) { next(error); }
}

export async function updateUserStatus(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid user id' });
    const { status } = req.body ?? {};
    if (!['active', 'suspended'].includes(status)) return res.status(400).json({ message: 'Status must be active or suspended.' });
    const target = await User.findById(req.params.id).select('fullName email role status createdAt');
    if (!target) return res.status(404).json({ message: 'User not found' });
    if (target._id.equals(req.user._id) && status === 'suspended') return res.status(400).json({ message: 'You cannot suspend your own account.' });
    if (target.role === 'admin' && target.status === 'active' && status === 'suspended') {
      const activeAdmins = await User.countDocuments({ role: 'admin', status: 'active' });
      if (activeAdmins <= 1) return res.status(409).json({ message: 'The last active admin cannot be suspended.' });
    }
    target.status = status;
    await target.save();
    return res.json({ user: { id: target._id, fullName: target.fullName, email: target.email, role: target.role, status: target.status, createdAt: target.createdAt } });
  } catch (error) { next(error); }
}

export async function updateUserRole(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid user id' });
    const { role } = req.body ?? {};
    if (!['user', 'admin'].includes(role)) return res.status(400).json({ message: 'Role must be user or admin.' });
    const target = await User.findById(req.params.id).select('fullName email role status createdAt');
    if (!target) return res.status(404).json({ message: 'User not found' });
    if (target._id.equals(req.user._id) && role !== 'admin') return res.status(400).json({ message: 'You cannot remove your own admin role.' });
    if (target.role === 'admin' && target.status === 'active' && role === 'user') {
      const activeAdmins = await User.countDocuments({ role: 'admin', status: 'active' });
      if (activeAdmins <= 1) return res.status(409).json({ message: 'The last active admin cannot be demoted.' });
    }
    target.role = role;
    await target.save();
    return res.json({ user: { id: target._id, fullName: target.fullName, email: target.email, role: target.role, status: target.status, createdAt: target.createdAt } });
  } catch (error) { next(error); }
}
