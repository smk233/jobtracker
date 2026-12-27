import { after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../app.js';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import Interview from '../models/Interview.js';
import Job from '../models/Job.js';
import Preferences from '../models/Preferences.js';
import Reminder from '../models/Reminder.js';
import Session from '../models/Session.js';
import User from '../models/User.js';

let mongo;
let emailNumber = 0;
let completedTests = 0;
after(async () => {
  try {
    await mongoose.disconnect();
  } finally {
    await mongo?.stop();
  }
});
mongo = await MongoMemoryServer.create({ binary: { version: process.env.MONGOMS_VERSION || '8.2.6' } });
await connectDatabase(mongo.getUri());
if (mongoose.connection.readyState !== 1) throw new Error('Default Mongoose connection did not open for job tests');
if (Job.db !== mongoose.connection) throw new Error('Job model is not using the connected default Mongoose connection');
afterEach(async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([Interview.deleteMany({}), Job.deleteMany({}), Preferences.deleteMany({}), Reminder.deleteMany({}), Session.deleteMany({}), User.deleteMany({})]);
    }
  } finally {
    completedTests += 1;
    if (completedTests === 3) {
      try {
        await mongoose.disconnect();
      } finally {
        await mongo?.stop();
      }
    }
  }
});

async function signedIn() {
  const browser = request.agent(app);
  const n = ++emailNumber;
  await browser.post('/api/auth/register').send({ fullName: `Tester ${n}`, email: `tester${n}@example.com`, password: 'test-password-123' }).expect(201);
  return browser;
}

test('scopes application CRUD, search, filters, pagination and statistics to the signed-in account', async () => {
  const owner = await signedIn();
  const other = await signedIn();
  const created = await owner.post('/api/jobs').send({ company: 'Acme', position: 'Engineer', status: 'Applied' }).expect(201);
  await owner.post('/api/jobs').send({ company: 'Northwind', position: 'Designer', status: 'Interview' }).expect(201);
  const listing = await owner.get('/api/jobs?search=acm&status=Applied&page=1&limit=1').expect(200);
  assert.equal(listing.body.items.length, 1);
  assert.equal(listing.body.total, 1);
  const updated = await owner.patch(`/api/jobs/${created.body._id}`).send({ status: 'Selected', owner: (await other.get('/api/auth/me')).body.user.id }).expect(200);
  assert.equal(updated.body.status, 'Selected');
  assert.notEqual(String(updated.body.owner), (await other.get('/api/auth/me')).body.user.id);
  assert.equal((await owner.get('/api/jobs/stats').expect(200)).body.byStatus.Selected, 1);
  assert.equal((await other.get('/api/jobs').expect(200)).body.total, 0);
  await other.get(`/api/jobs/${created.body._id}`).expect(404);
  await other.patch(`/api/jobs/${created.body._id}`).send({ company: 'Taken' }).expect(404);
  await other.delete(`/api/jobs/${created.body._id}`).expect(404);
  await owner.delete(`/api/jobs/${created.body._id}`).expect(204);
});

test('protects personal routes and supports interview, reminder and preferences records', async () => {
  await request(app).get('/api/jobs').expect(401);
  const owner = await signedIn();
  const another = await signedIn();
  const job = await owner.post('/api/jobs').send({ company: 'Acme', position: 'Engineer' }).expect(201);
  const interview = await owner.post('/api/interviews').send({ job: job.body._id, scheduledAt: '2026-12-30T10:00:00Z', recruiterName: 'Robin' }).expect(201);
  await owner.patch(`/api/interviews/${interview.body._id}`).send({ status: 'Completed' }).expect(200);
  await another.patch(`/api/interviews/${interview.body._id}`).send({ status: 'Cancelled' }).expect(404);
  const reminder = await owner.post('/api/reminders').send({ job: job.body._id, interview: interview.body._id, title: 'Send thank you', dueAt: '2026-12-31T10:00:00Z' }).expect(201);
  await owner.patch(`/api/reminders/${reminder.body._id}`).send({ status: 'Completed' }).expect(200);
  await another.get('/api/reminders').expect(200).then(({ body }) => assert.equal(body.length, 0));
  await owner.patch('/api/preferences').send({ theme: 'dark', weekStartsOn: 'sunday' }).expect(200);
  assert.equal((await owner.get('/api/preferences').expect(200)).body.theme, 'dark');
  assert.equal((await another.get('/api/preferences').expect(200)).body.theme, 'light');
});

test('rejects invalid fields and invalid status filters', async () => {
  const browser = await signedIn();
  await browser.post('/api/jobs').send({ position: 'Engineer' }).expect(400);
  await browser.post('/api/jobs').send({ company: 'Acme', position: 'Engineer', status: 'Unknown' }).expect(400);
  await browser.get('/api/jobs?status=Unknown').expect(400);
});
