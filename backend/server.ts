import dns from 'node:dns';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { connectDB } from './db.ts';
import apiRouter from './api.ts';

dns.setServers(['8.8.8.8', '8.8.4.4']);
dotenv.config({ override: true });

async function startBackend() {
  await connectDB();

  const app = express();
  const PORT = Number(process.env.PORT) || 5000;
  const allowedOrigin = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((s) => s.trim())
    : true;

  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'DevNixEdu Backend API is running.',
    });
  });

  app.use('/api', apiRouter);

  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'API route not found.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DevNixEdu Backend API running on http://0.0.0.0:${PORT}`);
  });
}

startBackend();
