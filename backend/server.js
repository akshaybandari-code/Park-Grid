import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env, isProduction, sanitizeSecretText, validateEnvironment } from './config/env.js';
import { buildAllowedOrigins, expressCorsOptionsDelegate } from './config/cors.js';
import { connectDatabase } from '../database/mongodb/connection.js';
import apiRouter from './routes/api.js';
import { apiErrorHandler, apiNotFoundHandler } from './middleware/errorHandler.js';
import { initSocketIO } from './sockets/socket.js';
import { startExpiryScheduler } from './services/expiryScheduler.js';

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(CURRENT_DIR, '..');
const FRONTEND_DIR = path.join(PROJECT_ROOT, 'frontend');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');

async function bootstrap() {
  validateEnvironment();

  const dbOk = await connectDatabase();
  if (isProduction() && !dbOk) {
    throw new Error(
      '[ParkGrid] Production startup halted because MongoDB Atlas connection to database "parkgrid" failed.'
    );
  }

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  app.use(cors(expressCorsOptionsDelegate));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api', apiRouter);
  app.use('/api', apiNotFoundHandler);
  app.use(apiErrorHandler);

  const httpServer = http.createServer(app);
  initSocketIO(httpServer);

  startExpiryScheduler();

  if (!isProduction()) {
    const viteModule = await import('vite');
    const vite = await viteModule.createServer({
      configFile: path.join(FRONTEND_DIR, 'vite.config.js'),
      root: FRONTEND_DIR,
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  httpServer.listen(env.port, '0.0.0.0', () => {
    const origins = buildAllowedOrigins();
    console.log('[ParkGrid] Server listening on http://localhost:' + env.port);
    console.log(
      '[ParkGrid] Allowed CORS origins:',
      origins.length > 0 ? origins.join(', ') : '(same-origin only)'
    );
  });
}

bootstrap().catch((err) => {
  const safeMsg = sanitizeSecretText(err instanceof Error ? err.message : String(err));
  console.error('[ParkGrid] Fatal startup error:', safeMsg);
  process.exit(1);
});
