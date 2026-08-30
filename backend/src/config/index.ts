import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  dataDir: path.resolve(process.cwd(), 'data'),
  reposDir: path.resolve(process.cwd(), 'data', 'repos'),
  dbDir: path.resolve(process.cwd(), 'data', 'db'),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};
