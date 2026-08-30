import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AIClient } from '../services/aiClient.js';
import { store, ChatMessage } from '../services/store.js';

const router = Router();

// GET /api/chat/:projectId/history
router.get('/:projectId/history', (req: Request, res: Response) => {
  const projectId = String(req.params.projectId);
  const messages = store.getMessages(projectId);
  res.json(messages);
});

// DELETE /api/chat/:projectId/history
router.delete('/:projectId/history', (req: Request, res: Response) => {
  const projectId = String(req.params.projectId);
  store.clearMessages(projectId);
  res.json({ success: true });
});

// POST /api/chat/stream
router.post('/stream', async (req: Request, res: Response) => {
  const { projectId, query, activeFile, selectedCode, model } = req.body;
  if (!projectId || !query) {
    return res.status(400).json({ error: 'projectId and query are required' });
  }

  const apiKey = (req.headers['x-gemini-key'] as string) || '';

  // Store user message
  const userMsg: ChatMessage = {
    id: uuidv4(),
    projectId: String(projectId),
    role: 'user',
    content: query,
    createdAt: new Date().toISOString(),
  };
  store.addMessage(String(projectId), userMsg);

  const history = store.getMessages(String(projectId)).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const chatPayload = {
    project_id: projectId,
    query,
    history,
    active_file: activeFile,
    selected_code: selectedCode,
    model,
  };

  await AIClient.streamChat(chatPayload, res, apiKey);
});

// POST /api/chat/:projectId/save-assistant-msg
router.post('/:projectId/save-assistant-msg', (req: Request, res: Response) => {
  const projectId = String(req.params.projectId);
  const { content, citations, thought_steps } = req.body;
  const assistantMsg: ChatMessage = {
    id: uuidv4(),
    projectId,
    role: 'assistant',
    content,
    citations,
    thought_steps,
    createdAt: new Date().toISOString(),
  };
  store.addMessage(projectId, assistantMsg);
  res.json({ success: true, message: assistantMsg });
});

export default router;
