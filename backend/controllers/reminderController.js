import mongoose from 'mongoose';
import Interview from '../models/Interview.js';
import Job from '../models/Job.js';
import Reminder from '../models/Reminder.js';

const fields = ['job', 'interview', 'title', 'dueAt', 'notes', 'status'];
const pickFields = (body) => Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));
const validId = (id) => mongoose.isValidObjectId(id);

async function validateRelations(owner, values) {
  if (values.job && (!validId(values.job) || !(await Job.exists({ _id: values.job, owner })))) return false;
  if (values.interview && (!validId(values.interview) || !(await Interview.exists({ _id: values.interview, owner })))) return false;
  return true;
}

export async function listReminders(req, res, next) {
  try {
    const filter = { owner: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    const reminders = await Reminder.find(filter).populate('job', 'company position').populate('interview', 'scheduledAt kind').sort({ dueAt: 1 });
    return res.json(reminders);
  } catch (error) { next(error); }
}

export async function createReminder(req, res, next) {
  try {
    const values = pickFields(req.body ?? {});
    if (!(await validateRelations(req.user._id, values))) return res.status(400).json({ message: 'Reminder references must belong to this account.' });
    const reminder = await Reminder.create({ ...values, owner: req.user._id });
    return res.status(201).json(reminder);
  } catch (error) { next(error); }
}

export async function updateReminder(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid reminder id' });
    const values = pickFields(req.body ?? {});
    if (!(await validateRelations(req.user._id, values))) return res.status(400).json({ message: 'Reminder references must belong to this account.' });
    const reminder = await Reminder.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, values, { new: true, runValidators: true });
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });
    return res.json(reminder);
  } catch (error) { next(error); }
}

export async function deleteReminder(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid reminder id' });
    const reminder = await Reminder.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });
    return res.status(204).end();
  } catch (error) { next(error); }
}
