import mongoose from 'mongoose';
import Job, { JOB_STATUSES } from '../models/Job.js';

const fields = ['company', 'position', 'location', 'status', 'appliedDate', 'salary', 'jobUrl', 'notes'];
const pickFields = (body) => Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));
const validId = (id) => mongoose.isValidObjectId(id);
const escaped = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listJobs(req, res, next) {
  try {
    const query = { owner: req.user._id };
    if (req.query.status && req.query.status !== 'All') {
      if (!JOB_STATUSES.includes(req.query.status)) return res.status(400).json({ message: 'Invalid status filter' });
      query.status = req.query.status;
    }
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const search = escaped(req.query.search.trim().slice(0, 100));
      query.$or = ['company', 'position', 'location'].map((field) => ({ [field]: { $regex: search, $options: 'i' } }));
    }
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const allowedSort = new Set(['company', 'position', 'status', 'appliedDate', 'createdAt', 'updatedAt']);
    const sortBy = allowedSort.has(req.query.sort) ? req.query.sort : 'appliedDate';
    const direction = req.query.order === 'asc' ? 1 : -1;
    const [items, total] = await Promise.all([
      Job.find(query).sort({ [sortBy]: direction, _id: -1 }).skip((page - 1) * limit).limit(limit),
      Job.countDocuments(query)
    ]);
    return res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
}

export async function getJobStats(req, res, next) {
  try {
    const grouped = await Job.aggregate([
      { $match: { owner: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const byStatus = Object.fromEntries(JOB_STATUSES.map((status) => [status, 0]));
    grouped.forEach(({ _id, count }) => { byStatus[_id] = count; });
    const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
    return res.json({ total, byStatus });
  } catch (error) { next(error); }
}

export async function getJob(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid job id' });
    const job = await Job.findOne({ _id: req.params.id, owner: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });
    return res.json(job);
  } catch (error) { next(error); }
}

export async function createJob(req, res, next) {
  try {
    const job = await Job.create({ ...pickFields(req.body ?? {}), owner: req.user._id });
    return res.status(201).json(job);
  } catch (error) { next(error); }
}

export async function updateJob(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid job id' });
    const job = await Job.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, pickFields(req.body ?? {}), { new: true, runValidators: true });
    if (!job) return res.status(404).json({ message: 'Job not found' });
    return res.json(job);
  } catch (error) { next(error); }
}

export async function deleteJob(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid job id' });
    const job = await Job.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });
    return res.status(204).end();
  } catch (error) { next(error); }
}
