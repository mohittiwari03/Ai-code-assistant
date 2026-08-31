import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import projectsRouter from './routes/projects.js';
import reposRouter from './routes/repos.js';
import chatRouter from './routes/chat.js';
import toolsRouter from './routes/tools.js';

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

import axios from 'axios';

// Health Check
app.get('/api/health', async (_req: express.Request, res: express.Response) => {
  let aiServiceStatus = 'unknown';
  let aiServiceError: string | null = null;

  try {
    const aiHealth = await axios.get(`${config.aiServiceUrl}/health`, { timeout: 3500 });
    aiServiceStatus = aiHealth.data?.status || 'ok';
  } catch (err: any) {
    aiServiceStatus = 'unreachable';
    aiServiceError = err.message;
  }

  res.json({
    status: 'ok',
    service: 'AI Codebase Assistant - Backend Gateway',
    timestamp: new Date().toISOString(),
    aiService: {
      url: config.aiServiceUrl,
      status: aiServiceStatus,
      error: aiServiceError,
    },
  });
});

// Mount Routes
app.use('/api/projects', projectsRouter);
app.use('/api/repos', reposRouter);
app.use('/api/chat', chatRouter);
app.use('/api/tools', toolsRouter);

// Global Error Handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

app.listen(config.port, () => {
  console.log(`====================================================`);
  console.log(`🚀 Backend Gateway running on http://localhost:${config.port}`);
  console.log(`🤖 Connected to AI Service at ${config.aiServiceUrl}`);
  console.log(`====================================================`);
});
