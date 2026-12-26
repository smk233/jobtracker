import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { connectDatabase } from '../config/db.js';

const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
if (!email) throw new Error('Set BOOTSTRAP_ADMIN_EMAIL to the existing account that should become the first admin.');
try {
  await connectDatabase();
  const activeAdmin = await User.exists({ role: 'admin', status: 'active' });
  if (activeAdmin) throw new Error('An active admin already exists; bootstrap is one-time only.');
  const result = await User.updateOne({ email }, { $set: { role: 'admin', status: 'active' } });
  if (!result.matchedCount) throw new Error('No account has that email. Register the account first, then run bootstrap again.');
  console.log('First admin role assigned. Remove BOOTSTRAP_ADMIN_EMAIL from the environment.');
} finally { await mongoose.disconnect(); }
