import { Router, Request, Response } from 'express';
import { AIClient } from '../services/aiClient.js';

const router = Router();

// GET /api/tools/:projectId/graph
router.get('/:projectId/graph', async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId);
  try {
    const graph = await AIClient.getDependencyGraph(projectId);
    res.json(graph);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to get dependency graph', details: err.message });
  }
});

// GET /api/tools/:projectId/symbols
router.get('/:projectId/symbols', async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId);
  try {
    const symbols = await AIClient.getParsedFiles(projectId);
    res.json(symbols);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to get project symbols', details: err.message });
  }
});

// POST /api/tools/bugs
router.post('/bugs', async (req: Request, res: Response) => {
  const apiKey = (req.headers['x-gemini-key'] as string) || '';
  try {
    const result = await AIClient.runTool('bugs', req.body, apiKey);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Bug scan failed', details: err.message });
  }
});

// POST /api/tools/tests
router.post('/tests', async (req: Request, res: Response) => {
  const apiKey = (req.headers['x-gemini-key'] as string) || '';
  try {
    const result = await AIClient.runTool('tests', req.body, apiKey);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Test generation failed', details: err.message });
  }
});

// POST /api/tools/refactor
router.post('/refactor', async (req: Request, res: Response) => {
  const apiKey = (req.headers['x-gemini-key'] as string) || '';
  try {
    const result = await AIClient.runTool('refactor', req.body, apiKey);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Refactoring failed', details: err.message });
  }
});

export default router;
