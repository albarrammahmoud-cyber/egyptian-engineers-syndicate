// مدخل Vercel Serverless الموحد لكافة مسارات /api/*
import { app, ensureDatabaseReady } from '../server/index.js';

export default async function handler(req, res) {
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  await ensureDatabaseReady();
  return app(req, res);
}
