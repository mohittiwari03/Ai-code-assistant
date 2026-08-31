import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const getAiServiceUrl = (): string => {
  let url = (process.env.AI_SERVICE_URL || 'http://localhost:8000').trim();
  if (!url) {
    url = 'http://localhost:8000';
  }
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    // If it's localhost, an internal hostname, or has a port without a public domain (.com, .io, etc.), use http
    if (url.includes('localhost') || url.includes('.internal') || url.includes(':10000') || url.includes(':8000') || (url.includes(':') && !url.includes('.'))) {
      url = `http://${url}`;
    } else {
      url = `https://${url}`;
    }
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

