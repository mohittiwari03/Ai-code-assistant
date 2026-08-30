import axios, { AxiosResponse } from 'axios';
import { Response } from 'express';
import { config } from '../config/index.js';

export class AIClient {
  public static async indexRepo(projectId: string, repoPath: string, apiKey: string = ''): Promise<any> {
    const url = `${config.aiServiceUrl}/api/index`;
    const resp = await axios.post(
      url,
      {
        project_id: projectId,
        repo_path: repoPath,
      },
      {
        headers: {
          'x-gemini-key': apiKey || config.geminiApiKey,
        },
        timeout: 120000,
      }
    );
    return resp.data;
  }

  public static async searchCode(projectId: string, query: string, apiKey: string = ''): Promise<any> {
    const url = `${config.aiServiceUrl}/api/search`;
    const resp = await axios.post(
      url,
      {
        project_id: projectId,
        query,
        limit: 10,
      },
      {
        headers: {
          'x-gemini-key': apiKey || config.geminiApiKey,
        },
      }
    );
    return resp.data;
  }

  public static async streamChat(chatPayload: any, res: Response, apiKey: string = ''): Promise<void> {
    const url = `${config.aiServiceUrl}/api/agent/chat`;

    try {
      const response: AxiosResponse = await axios.post(url, chatPayload, {
        headers: {
          'x-gemini-key': apiKey || config.geminiApiKey,
        },
        responseType: 'stream',
      });

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      response.data.on('data', (chunk: Buffer) => {
        res.write(chunk);
      });

      response.data.on('end', () => {
        res.end();
      });

      response.data.on('error', (err: any) => {
        console.error('SSE Stream error from AI service:', err);
        res.end();
      });
    } catch (err: any) {
      console.error('Error connecting to AI service chat:', err.message);
      res.status(502).json({ error: 'AI Service unavailable', details: err.message });
    }
  }

  public static async getDependencyGraph(projectId: string): Promise<any> {
    const url = `${config.aiServiceUrl}/api/index/${projectId}/graph`;
    const resp = await axios.get(url);
    return resp.data;
  }

  public static async getParsedFiles(projectId: string): Promise<any> {
    const url = `${config.aiServiceUrl}/api/index/${projectId}/files`;
    const resp = await axios.get(url);
    return resp.data;
  }

  public static async runTool(tool: 'bugs' | 'tests' | 'refactor', payload: any, apiKey: string = ''): Promise<any> {
    const url = `${config.aiServiceUrl}/api/tools/${tool}`;
    const resp = await axios.post(url, payload, {
      headers: {
        'x-gemini-key': apiKey || config.geminiApiKey,
      },
      timeout: 60000,
    });
    return resp.data;
  }
}
