import { after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDatabase } from '../config/db.js';
import Session from '../models/Session.js';
import User from '../models/User.js';
import Job from '../models/Job.js';

let mongo;
let completedTests = 0;
const sentLinks = [];
const app = createApp({ mailer: { sendPasswordReset: async ({ to, url }) => { sentLinks.push({ to, url }); } } });
after(async () => {
  try {
    await mongoose.disconnect();
  } finally {
    await mongo?.stop();
  }
});
mongo = await MongoMemoryServer.create({ binary: { version: process.env.MONGOMS_VERSION || '8.2.6' } });
await connectDatabase(mongo.getUri());
assert.equal(mongoose.connection.readyState, 1, 'default Mongoose connection should be open before tests');
assert.equal(User.db, mongoose.connection, 'models should use the connected default connection');
afterEach(async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([User.deleteMany({}), Session.deleteMany({}), Job.deleteMany({})]);
    }
    sentLinks.length = 0;
  } finally {
    completedTests += 1;
    if (completedTests === 5) {
      try {
        await mongoose.disconnect();
      } finally {
        await mongo?.stop();
      }
    }
  }
});

test('registers a normal user, persists an authenticated session, and logs out', async () => {
  const browser = request.agent(app);
  const response = await browser.post('/api/auth/register').send({ fullName: 'Taylor Example', email: 'Taylor@example.com', password: 'correct horse battery' }).expect(201);
  assert.equal(response.body.user.role, 'user');
  assert.equal(response.body.user.email, 'taylor@example.com');
  assert.equal(response.headers['set-cookie'][0].includes('HttpOnly'), true);
  assert.equal((await browser.get('/api/auth/me').expect(200)).body.user.fullName, 'Taylor Example');
  await browser.post('/api/auth/logout').expect(204);
  await browser.get('/api/auth/me').expect(401);
  assert.equal(await Session.countDocuments(), 0);
});

test('rejects invalid credentials and duplicate registrations', async () => {
  const payload = { fullName: 'Sam Example', email: 'sam@example.com', password: 'long-enough-password' };
  await request(app).post('/api/auth/register').send(payload).expect(201);
  await request(app).post('/api/auth/register').send(payload).expect(409);
  await request(app).post('/api/auth/login').send({ email: payload.email, password: 'incorrect-password' }).expect(401);
});

test('sends a non-enumerating reset email and invalidates old sessions after reset', async () => {
  const browser = request.agent(app);
  await browser.post('/api/auth/register').send({ fullName: 'Morgan Example', email: 'morgan@example.com', password: 'old-password-123' }).expect(201);
  const resetResponse = await request(app).post('/api/auth/forgot-password').send({ email: 'morgan@example.com' }).expect(200);
  assert.match(resetResponse.body.message, /If an account exists/);
  assert.equal(sentLinks.length, 1);
  const token = new URL(sentLinks[0].url).pathname.split('/').at(-1);
  await request(app).post('/api/auth/reset-password').send({ token, password: 'new-password-456' }).expect(200);
  await browser.get('/api/auth/me').expect(401);
  await request(app).post('/api/auth/login').send({ email: 'morgan@example.com', password: 'new-password-456' }).expect(200);
  await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' }).expect(200);
  assert.equal(sentLinks.length, 1);
});

test('returns a generic reset error for expired or malformed tokens', async () => {
  await request(app).post('/api/auth/reset-password').send({ token: 'bad', password: 'new-password-456' }).expect(400);
});

test('restricts user administration, hides private application fields, and protects the last active admin', async () => {
  const adminBrowser = request.agent(app);
  const first = await adminBrowser.post('/api/auth/register').send({ fullName: 'Admin One', email: 'admin-one@example.com', password: 'password-12345' }).expect(201);
  await User.findByIdAndUpdate(first.body.user.id, { role: 'admin' });
  const normalBrowser = request.agent(app);
  const normal = await normalBrowser.post('/api/auth/register').send({ fullName: 'Private User', email: 'private@example.com', password: 'password-12345' }).expect(201);
  await normalBrowser.post('/api/jobs').send({ company: 'Private Co', position: 'Secret role', notes: 'private description' }).expect(201);
  await normalBrowser.get('/api/admin/users').expect(403);
  const listed = await adminBrowser.get('/api/admin/users?search=private').expect(200);
  assert.equal(listed.body.summary.total, 2);
  assert.equal(listed.body.users[0].applicationCount, 1);
  assert.equal(JSON.stringify(listed.body).includes('private description'), false);
  await adminBrowser.patch(`/api/admin/users/${normal.body.user.id}/status`).send({ status: 'suspended' }).expect(200);
  await normalBrowser.get('/api/auth/me').expect(401);
  await adminBrowser.patch(`/api/admin/users/${first.body.user.id}/status`).send({ status: 'suspended' }).expect(409);
  await adminBrowser.patch(`/api/admin/users/${first.body.user.id}/role`).send({ role: 'user' }).expect(409);
});
