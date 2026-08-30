import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const getAiServiceUrl = (): string => {
  let url = (process.env.AI_SERVICE_URL || 'http://localhost:8000').trim();
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = `https://${url}`;
  }
  return url.replace(/\/+$/, '');
};

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  aiServiceUrl: getAiServiceUrl(),
  dataDir: path.resolve(process.cwd(), 'data'),
  reposDir: path.resolve(process.cwd(), 'data', 'repos'),
  dbDir: path.resolve(process.cwd(), 'data', 'db'),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};

