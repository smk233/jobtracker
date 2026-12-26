import mongoose from 'mongoose';

const preferencesSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
  weekStartsOn: { type: String, enum: ['sunday', 'monday'], default: 'monday' },
  dateFormat: { type: String, enum: ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'], default: 'MM/DD/YYYY' },
  emailReminders: { type: Boolean, default: true }
}, { timestamps: true, versionKey: false });

export default mongoose.model('Preferences', preferencesSchema);
