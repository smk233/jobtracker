import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  scheduledAt: { type: Date, required: true },
  kind: { type: String, trim: true, maxlength: 80, default: 'Interview' },
  recruiterName: { type: String, trim: true, maxlength: 120, default: '' },
  recruiterEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
  meetingUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  notes: { type: String, trim: true, maxlength: 5000, default: '' },
  status: { type: String, enum: ['Scheduled', 'Completed', 'Cancelled'], default: 'Scheduled', required: true }
}, { timestamps: true, versionKey: false });

interviewSchema.index({ owner: 1, scheduledAt: 1 });
export default mongoose.model('Interview', interviewSchema);
