import mongoose from 'mongoose';

export const JOB_STATUSES = ['Applied', 'Interview', 'Offer', 'Selected', 'Rejected'];

const jobSchema = new mongoose.Schema({
  company: { type: String, required: true, trim: true, maxlength: 120 },
  position: { type: String, required: true, trim: true, maxlength: 120 },
  location: { type: String, trim: true, maxlength: 120, default: '' },
  status: { type: String, enum: JOB_STATUSES, default: 'Applied', required: true },
  appliedDate: { type: Date, default: Date.now, required: true },
  salary: { type: String, trim: true, maxlength: 80, default: '' },
  jobUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  notes: { type: String, trim: true, maxlength: 5000, default: '' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }
}, { timestamps: true, versionKey: false });

export default mongoose.model('Job', jobSchema);
