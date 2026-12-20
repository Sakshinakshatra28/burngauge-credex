import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import { APP_NAME } from '@optimizer/shared';
import analyzeRoutes from './routes/analyzeRoutes.js';
import intakeRoutes from './routes/intakeRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import shareMetaRoutes from './routes/shareMetaRoutes.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 4000);

app.use(
  helmet({
    contentSecurityPolicy: false,
  }),
);
app.use(cors({ origin: process.env.APP_BASE_URL ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: APP_NAME, timestamp: new Date().toISOString() });
});

app.use('/api', analyzeRoutes);
app.use('/api', intakeRoutes);
app.use('/api', reportRoutes);
app.use('/', shareMetaRoutes);

// Serve built React frontend in production/single-server mode
const clientDistDir = path.resolve(process.cwd(), '../client/dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

const isDirectRun =
  process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js');

if (isDirectRun) {
  app.listen(port, () => {
    console.log(`${APP_NAME} API server listening on http://localhost:${port}`);
  });
}

export default app;
