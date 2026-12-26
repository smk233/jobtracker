import mongoose from 'mongoose';
import Interview from '../models/Interview.js';
import Job from '../models/Job.js';

const fields = ['job', 'scheduledAt', 'kind', 'recruiterName', 'recruiterEmail', 'meetingUrl', 'notes', 'status'];
const pickFields = (body) => Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));
const validId = (id) => mongoose.isValidObjectId(id);

async function ownJob(userId, jobId) {
  return Boolean(validId(jobId) && await Job.exists({ _id: jobId, owner: userId }));
}

export async function listInterviews(req, res, next) {
  try {
    const filter = { owner: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    const interviews = await Interview.find(filter).populate('job', 'company position').sort({ scheduledAt: 1 });
    return res.json(interviews);
  } catch (error) { next(error); }
}

export async function createInterview(req, res, next) {
  try {
    const values = pickFields(req.body ?? {});
    if (!(await ownJob(req.user._id, values.job))) return res.status(400).json({ message: 'A job owned by this account is required.' });
    const interview = await Interview.create({ ...values, owner: req.user._id });
    return res.status(201).json(interview);
  } catch (error) { next(error); }
}

export async function updateInterview(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid interview id' });
    const values = pickFields(req.body ?? {});
    if (values.job && !(await ownJob(req.user._id, values.job))) return res.status(400).json({ message: 'A job owned by this account is required.' });
    const interview = await Interview.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, values, { new: true, runValidators: true }).populate('job', 'company position');
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    return res.json(interview);
  } catch (error) { next(error); }
}

export async function deleteInterview(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid interview id' });
    const result = await Interview.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!result) return res.status(404).json({ message: 'Interview not found' });
    return res.status(204).end();
  } catch (error) { next(error); }
}
