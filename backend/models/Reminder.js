import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  interview: { type: mongoose.Schema.Types.ObjectId, ref: 'Interview' },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 180 },
  dueAt: { type: Date, required: true },
  notes: { type: String, trim: true, maxlength: 2000, default: '' },
  status: { type: String, enum: ['Pending', 'Completed', 'Cancelled'], default: 'Pending', required: true }
}, { timestamps: true, versionKey: false });

reminderSchema.index({ owner: 1, dueAt: 1 });
export default mongoose.model('Reminder', reminderSchema);
