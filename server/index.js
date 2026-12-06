import 'dotenv/config';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import applicationRoutes from './routes/applications.js';
import Application from './models/Application.js';
import Counter from './models/Counter.js';
import GoogleChallenge from './models/GoogleChallenge.js';
import Session from './models/Session.js';
import User from './models/User.js';

const app = express();
const PORT = process.env.PORT || 5000;

const googleIdentity = 'https://accounts.google.com/gsi/';
app.use(helmet({
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  contentSecurityPolicy: {
    directives: {
      scriptSrc: ["'self'", `${googleIdentity}client`],
      styleSrc: ["'self'", 'https:', "'unsafe-inline'", `${googleIdentity}style`],
      connectSrc: ["'self'", googleIdentity],
      frameSrc: [googleIdentity],
    },
  },
}));
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.get('/api/health', (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
});
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
}));
app.use((req, res, next) => {
  if (['POST', 'PATCH'].includes(req.method) && !req.is('application/json')) {
    return res.status(415).json({ message: 'Send an application/json request.' });
  }
  next();
});

app.use('/api/auth', express.json({ limit: '32kb' }), authRoutes);
app.use('/api/applications', applicationRoutes);
if (process.env.SERVE_FRONTEND === '1') {
  const dist = fileURLToPath(new URL('../dist/', import.meta.url));
  const indexPage = join(dist, 'index.html');
  if (!existsSync(indexPage)) throw new Error('Build the frontend before setting SERVE_FRONTEND=1.');
  app.use('/api', (_req, res) => res.status(404).json({ message: 'Route not found.' }));
  app.use(express.static(dist));
  app.get(/^\/[^.]*$/, (_req, res) => res.sendFile(indexPage));
}
app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }));

app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON request.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request exceeds the permitted size.' });
  if (error.status === 415) return res.status(415).json({ message: 'Unsupported request encoding.' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'Check the submitted fields.' });
  console.error('Request failed:', error.name);
  res.status(500).json({ message: 'An internal server error occurred.' });
});

async function start() {
  const ttl = Number(process.env.JWT_TTL_SECONDS || 7200);
  if (Buffer.byteLength(process.env.JWT_SECRET || '') < 32 || !Number.isSafeInteger(ttl) || ttl < 1) {
    throw new Error('Set JWT_SECRET to at least 32 bytes and JWT_TTL_SECONDS to a positive integer.');
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Application.init(), Counter.init(), GoogleChallenge.init(), Session.init(), User.init()]);

  // Retain existing sequential references while leaving future allocations atomic.
  const [highest] = await Application.aggregate([
    { $match: { appId: /^APP-\d{1,16}$/ } },
    { $project: { number: { $toLong: { $substrBytes: ['$appId', 4, 16] } } } },
    { $group: { _id: null, value: { $max: '$number' } } },
  ]);
  await Counter.updateOne(
    { _id: 'applications' }, { $max: { value: Math.max(1000, Number(highest?.value || 0)) } }, { upsert: true },
  );
  app.listen(PORT, process.env.BIND_HOST || '127.0.0.1', () => {
    console.log(`ScholarSecure API listening on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});
