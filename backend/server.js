import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB, getDbStatus } from './db.js';
import authRouter from './routes/auth.js';
import registrationsRouter from './routes/registrations.js';
import bookingsRouter from './routes/bookings.js';
import contactRouter from './routes/contact.js';

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '.env') });

const app = express();
const allowedOrigins = new Set([
  'https://abhishekrawat704235.github.io',
  'https://hstaekwondoacademy.in',
  'https://www.hstaekwondoacademy.in',
  'http://localhost:5173',
  process.env.FRONTEND_URL,
].filter(Boolean));

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
}));
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ service: 'High Skill Taekwondo API', status: 'online', health: '/api/status' });
});

app.get('/api/status', async (_req, res) => {
  try {
    await connectDB();
    return res.json({ status: 'online', timestamp: new Date().toISOString(), database: getDbStatus() });
  } catch (error) {
    console.error('[MongoDB] Health check failed:', error?.message || 'Unknown connection error');
    return res.status(503).json({
      status: 'degraded',
      timestamp: new Date().toISOString(),
      database: getDbStatus(),
      message: 'Database is unavailable. Check the Vercel MONGODB_URI and MongoDB Atlas Network Access settings.',
    });
  }
});

// Wait for MongoDB before handling data routes. In local development only,
// allow the existing in-memory fallback when MongoDB is not running.
app.use('/api', async (_req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[MongoDB] Using local in-memory fallback:', error?.message || 'Connection failed');
      return next();
    }
    console.error('[MongoDB] API request rejected:', error?.message || 'Connection failed');
    return res.status(503).json({ success: false, message: 'Database connection unavailable. Check backend configuration.' });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/registrations', registrationsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/contact', contactRouter);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

export default app;