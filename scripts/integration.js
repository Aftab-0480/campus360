import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { createApp } from '../server/app.js';
import { connect, seedDirectory, User } from '../server/models.js';

const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
assert.match(uri, /^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/, 'Use a local MongoDB server with no database in the URI.');
const db = 'campuscare_test_' + randomUUID().replaceAll('-', '');
const secret = randomBytes(32).toString('hex');
const origin = 'http://127.0.0.1:5173';
const studentData = {
  fullName: 'Avery Demo', department: 'Fictional Sciences', studentId: 'DEMO-123',
  email: 'avery@campus.example', password: 'synthetic passphrase', confirmPassword: 'synthetic passphrase',
  role: 'admin'
};
let server;
let cookie;
let base;
async function boot() {
  server = createApp({ secret, origin, secure: false }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
}
async function close() {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  server = null;
}
async function call(path, status, { method = 'GET', body, sid, requestOrigin = origin } = {}) {
  const headers = {};
  if (sid) headers.Cookie = sid;
  if (method !== 'GET') Object.assign(headers, { Origin: requestOrigin, 'Content-Type': 'application/json' });
  const response = await fetch(base + '/api' + path, { method, headers, body: JSON.stringify(body) });
  assert.equal(response.status, status, path);
  return { data: status === 204 ? null : await response.json(), setCookie: response.headers.get('set-cookie') };
}
try {
  await connect(uri.replace(/\/$/, '') + '/' + db);
  await seedDirectory();
  await seedDirectory();
  await User.create({ email: 'coordinator@campus.example', role: 'admin', fullName: 'Demo Coordinator',
    passwordHash: await bcrypt.hash(studentData.password, 12) });
  await boot();

  await call('/health', 200);
  const { data: directory } = await call('/services', 200);
  assert.equal(directory.length, 5);
  assert.equal((await call('/guidance', 200, { method: 'POST', body: { category: 'academic' } })).data.source, 'offline');
  await call('/auth/signup', 403, { method: 'POST', body: studentData, requestOrigin: 'https://unrelated.example' });
  await call('/auth/signup', 400, { method: 'POST', body: { ...studentData, confirmPassword: 'mismatch' } });
  const signup = await call('/auth/signup', 201, { method: 'POST', body: studentData });
  assert.equal(signup.data.role, 'student');
  assert.equal(signup.data.passwordHash, undefined);
  const record = await User.findOne({ email: studentData.email }).select('+passwordHash');
  assert.ok(await bcrypt.compare(studentData.password, record.passwordHash));
  assert.match(signup.setCookie, /HttpOnly/i);
  assert.match(signup.setCookie, /SameSite=Lax/i);
  assert.match(signup.setCookie, /Expires=/i);
  cookie = signup.setCookie.split(';')[0];
  await call('/auth/signup', 409, { method: 'POST', body: studentData });
  await call('/auth/signup', 409, { method: 'POST', body: { ...studentData, email: 'other@campus.example' } });

  await call('/appointments', 401);
  await call('/admin/appointments', 403, { sid: cookie });
  await call('/appointments', 400, { method: 'POST', sid: cookie,
    body: { serviceId: directory[0]._id, preferredDay: '2028-02-31' } });
  const preferredDay = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const { data: appointment } = await call('/appointments', 201, { method: 'POST', sid: cookie,
    body: { serviceId: directory[0]._id, preferredDay } });
  assert.equal(appointment.status, 'requested');
  const second = await call('/auth/signup', 201, { method: 'POST', body: {
    ...studentData, email: 'second@campus.example', studentId: 'DEMO-124'
  } });
  assert.deepEqual((await call('/appointments', 200, { sid: second.setCookie.split(';')[0] })).data, []);

  await close();
  await boot();
  assert.equal((await call('/auth/me', 200, { sid: cookie })).data.email, studentData.email);
  const admin = await call('/auth/login', 200, { method: 'POST',
    body: { email: 'coordinator@campus.example', password: studentData.password } });
  const adminCookie = admin.setCookie.split(';')[0];
  assert.equal(admin.data.role, 'admin');
  await call('/appointments', 403, { sid: adminCookie });
  const queue = await call('/admin/appointments', 200, { sid: adminCookie });
  assert.equal(queue.data.length, 1);
  assert.equal(queue.data[0].student, undefined);
  const update = { method: 'PATCH', sid: adminCookie, body: { from: 'requested', status: 'confirmed' } };
  await call('/admin/appointments/' + appointment._id, 200, update);
  await call('/admin/appointments/' + appointment._id, 409, update);
  await call('/admin/appointments/' + appointment._id, 400, {
    ...update, body: { from: 'confirmed', status: 'requested' }
  });
  const tracked = await call('/appointments', 200, { sid: cookie });
  assert.deepEqual(tracked.data[0].history.map(item => item.status), ['requested', 'confirmed']);
  await call('/auth/logout', 204, { method: 'POST', sid: cookie, body: {} });
  await call('/appointments', 401, { sid: cookie });
  await call('/auth/login', 401, { method: 'POST', body: { ...studentData, password: 'incorrect password' } });
  await call('/auth/login', 200, { method: 'POST', body: studentData });
  console.log('MongoDB API integration passed (auth, roles, persistence, directory, guidance, appointments and tracking).');
} finally {
  if (server) await close();
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
