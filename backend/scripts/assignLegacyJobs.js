import 'dotenv/config';
import mongoose from 'mongoose';
import Job from '../models/Job.js';
import User from '../models/User.js';
import { connectDatabase } from '../config/db.js';

const email = process.env.LEGACY_DATA_OWNER_EMAIL?.trim().toLowerCase();
if (!email) throw new Error('Set LEGACY_DATA_OWNER_EMAIL to the one account that should own existing unassigned applications.');
try {
  await connectDatabase();
  const user = await User.findOne({ email, status: 'active' }).select('_id email');
  if (!user) throw new Error('No active account has that email; no records were changed.');
  const unowned = await Job.countDocuments({ $or: [{ owner: { $exists: false } }, { owner: null }] });
  const alreadyOwned = await Job.countDocuments({ owner: user._id });
  if (unowned && alreadyOwned) throw new Error('The selected account already has owned jobs; refusing a mixed legacy migration. No records were changed.');
  if (!unowned) {
    console.log('No unassigned applications were found. No records were changed.');
  } else {
    const result = await Job.updateMany({ $or: [{ owner: { $exists: false } }, { owner: null }] }, { $set: { owner: user._id } });
    console.log(`Assigned ${result.modifiedCount} legacy application(s) to the selected account.`);
  }
} finally { await mongoose.disconnect(); }
