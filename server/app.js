import express from 'express';
import helmet from 'helmet';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Appointment, categories, Service, transitions, User } from './models.js';
import { demoEmail, field, validDay, validPassword } from './validation.js';
import { guidance } from './guidance.js';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const index = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const cookieName = 'campuscare.sid';
const publicUser = ({ _id, fullName, email, studentId, department, role }) =>
  ({ id: _id, fullName, email, studentId, department, role });
const fail = (res, status, error) => res.status(status).json({ error });

const authLimit = () => rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30,
  message: { error: 'Too many attempts. Try again in 15 minutes.' }
});

async function signIn(req, user) {
  await new Promise((resolve, reject) => req.session.regenerate(error => error ? reject(error) : resolve()));
  req.session.userId = user.id;
  await new Promise((resolve, reject) => req.session.save(error => error ? reject(error) : resolve()));
}

function requireRole(role) {
  return async (req, res, next) => {
    req.user = req.session.userId ? await User.findById(req.session.userId) : null;
    if (!req.user) return fail(res, 401, 'Please sign in.');
    if (req.user.role !== role) return fail(res, 403, 'This account cannot access this feature.');
    next();
  };
}

export function createApp(settings) {
  const app = express();
  const cookie = { httpOnly: true, sameSite: 'lax', secure: settings.secure, path: '/' };
  const dummyHash = bcrypt.hashSync('unused synthetic credential', 12);
  app.disable('x-powered-by');
  if (settings.secure) app.set('trust proxy', settings.trustProxy ?? 'loopback');
  app.use(helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: settings.secure ? [] : null } },
    strictTransportSecurity: settings.secure
  }));
  const api = express.Router();
  app.use('/api', api);
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (req.get('Origin') !== settings.origin) return fail(res, 403, 'Request origin is not allowed.');
    if (!req.is('application/json')) return fail(res, 415, 'Use application/json.');
    next();
  });
  api.use(express.json({ limit: '8kb' }));
  api.use(session({
    name: cookieName,
    secret: settings.secret,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ client: mongoose.connection.getClient(), dbName: mongoose.connection.name }),
    cookie: { ...cookie, maxAge: 8 * 60 * 60 * 1000 }
  }));

  api.get('/health', (_req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ ready });
  });
  api.get('/services', async (_req, res) => res.json(await Service.find().sort('name').lean()));
  api.post('/guidance', rateLimit({
    windowMs: 60_000, limit: 20, message: { error: 'Please wait before requesting more guidance.' }
  }), async (req, res) => {
    const { category, useAI } = req.body ?? {};
    if (!categories.includes(category)) return fail(res, 400, 'Choose a listed category.');
    res.json(await guidance(category, useAI === true));
  });

  api.post('/auth/signup', authLimit(), async (req, res) => {
    const { fullName, email, studentId, department, password, confirmPassword } = req.body ?? {};
    const name = field(fullName, 2, 80);
    const address = demoEmail(email);
    const id = field(studentId, 6, 17)?.toUpperCase();
    const course = field(department, 2, 80);
    if (!name || !address || !/^DEMO-[A-Z0-9]{1,12}$/.test(id ?? '') || !course) {
      return fail(res, 400, 'Enter a fictional name and department, a @campus.example email, and an ID like DEMO-001.');
    }
    if (!validPassword(password) || password !== confirmPassword) {
      return fail(res, 400, 'Use a matching password of at least 12 characters and at most 72 UTF-8 bytes.');
    }
    const user = await User.create({
      fullName: name, email: address, studentId: id, department: course,
      role: 'student', passwordHash: await bcrypt.hash(password, 12)
    });
    await signIn(req, user);
    res.status(201).json(publicUser(user));
  });
  api.post('/auth/login', authLimit(), async (req, res) => {
    const email = demoEmail(req.body?.email);
    const password = req.body?.password;
    if (!email || !validPassword(password)) return fail(res, 401, 'Email or password is incorrect.');
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!await bcrypt.compare(password, user?.passwordHash ?? dummyHash) || !user) {
      return fail(res, 401, 'Email or password is incorrect.');
    }
    await signIn(req, user);
    res.json(publicUser(user));
  });
  api.get('/auth/me', async (req, res) => {
    const user = req.session.userId ? await User.findById(req.session.userId) : null;
    res.json(user ? publicUser(user) : null);
  });
  api.post('/auth/logout', (req, res, next) => {
    req.session.destroy(error => {
      if (error) return next(error);
      res.clearCookie(cookieName, cookie).status(204).end();
    });
  });

  api.get('/appointments', requireRole('student'), async (req, res) => {
    res.json(await Appointment.find({ student: req.user.id }).populate('service', 'name').sort('-createdAt').lean());
  });
  api.post('/appointments', requireRole('student'), async (req, res) => {
    const { serviceId, preferredDay } = req.body ?? {};
    if (!mongoose.isObjectIdOrHexString(serviceId) || !validDay(preferredDay)) {
      return fail(res, 400, 'Choose a service and a valid date from today onward (UTC).');
    }
    if (!await Service.exists({ _id: serviceId })) return fail(res, 404, 'Service not found.');
    const appointment = await Appointment.create({
      student: req.user.id, service: serviceId, preferredDay,
      history: [{ status: 'requested', at: new Date() }]
    });
    res.status(201).json(appointment);
  });

  api.get('/admin/appointments', requireRole('admin'), async (_req, res) => {
    res.json(await Appointment.find().select('-student').populate('service', 'name').sort('-createdAt').lean());
  });
  api.patch('/admin/appointments/:id', requireRole('admin'), async (req, res) => {
    const { id } = req.params;
    const { from, status } = req.body ?? {};
    if (!mongoose.isObjectIdOrHexString(id) || typeof from !== 'string' ||
        !Object.hasOwn(transitions, from) || !transitions[from].includes(status)) {
      return fail(res, 400, 'Choose an allowed status transition.');
    }
    const result = await Appointment.findOneAndUpdate(
      { _id: id, status: from },
      { $set: { status }, $push: { history: { status, at: new Date() } } },
      { new: true }
    ).select('-student');
    if (!result) return fail(res, 409, 'The request changed or was removed. Refresh and try again.');
    res.json(result);
  });
  api.use((_req, res) => fail(res, 404, 'API route not found.'));
  app.use(express.static(dist));
  app.get('/{*page}', (_req, res) => {
    if (existsSync(index)) return res.sendFile(index);
    res.status(404).send('Run npm run build or open the Vite development URL.');
  });
  app.use((error, _req, res, _next) => {
    if (error.code === 11000) return fail(res, 409, 'That email or student ID is already registered.');
    if (error.status === 400 || error.status === 413) return fail(res, error.status, 'Invalid or oversized JSON.');
    console.error('Request failed:', error.name);
    fail(res, 500, 'Something went wrong. Try again.');
  });
  return app;
}
