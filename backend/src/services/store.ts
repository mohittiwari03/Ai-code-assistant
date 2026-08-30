import fs from 'fs';
import path from 'path';
import { config } from '../config/index.js';

export interface Project {
  id: string;
  name: string;
  description: string;
  repoUrl?: string;
  path: string;
  createdAt: string;
  isIndexed: boolean;
  stats?: {
    totalFiles: number;
    totalChunks: number;
    totalSymbols: number;
    languages: Record<string, number>;
  };
}

export interface ChatMessage {
  id: string;
  projectId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations?: Array<{
    file_path: string;
    start_line: number;
    end_line: number;
    snippet: string;
    symbol_name?: string;
  }>;
  thought_steps?: string[];
  createdAt: string;
}

class Store {
  private projectsFile: string;
  private messagesFile: string;
  private projects: Map<string, Project> = new Map();
  private messages: Map<string, ChatMessage[]> = new Map();

  constructor() {
    fs.mkdirSync(config.dbDir, { recursive: true });
    fs.mkdirSync(config.reposDir, { recursive: true });
    this.projectsFile = path.join(config.dbDir, 'projects.json');
    this.messagesFile = path.join(config.dbDir, 'messages.json');
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(this.projectsFile)) {
        const raw = fs.readFileSync(this.projectsFile, 'utf-8');
        const list: Project[] = JSON.parse(raw);
        list.forEach((p) => this.projects.set(p.id, p));
      }
      if (fs.existsSync(this.messagesFile)) {
        const raw = fs.readFileSync(this.messagesFile, 'utf-8');
        const map: Record<string, ChatMessage[]> = JSON.parse(raw);
        Object.entries(map).forEach(([k, v]) => this.messages.set(k, v));
      }
    } catch (e) {
      console.warn('Error loading store files, initializing empty store:', e);
    }
  }

  private persist() {
    try {
      fs.writeFileSync(this.projectsFile, JSON.stringify(Array.from(this.projects.values()), null, 2));
      const obj: Record<string, ChatMessage[]> = {};
      this.messages.forEach((v, k) => {
        obj[k] = v;
      });
      fs.writeFileSync(this.messagesFile, JSON.stringify(obj, null, 2));
    } catch (e) {
      console.error('Error persisting store:', e);
    }
  }

  public getProjects(): Project[] {
    return Array.from(this.projects.values());
  }

  public getProject(id: string): Project | undefined {
    return this.projects.get(id);
  }

  public saveProject(project: Project): Project {
    this.projects.set(project.id, project);
    this.persist();
    return project;
  }

  public deleteProject(id: string): boolean {
    const deleted = this.projects.delete(id);
    this.messages.delete(id);
    this.persist();
    return deleted;
  }

  public getMessages(projectId: string): ChatMessage[] {
    return this.messages.get(projectId) || [];
  }

  public addMessage(projectId: string, message: ChatMessage): void {
    const list = this.messages.get(projectId) || [];
    list.push(message);
    this.messages.set(projectId, list);
    this.persist();
  }

  public clearMessages(projectId: string): void {
    this.messages.set(projectId, []);
    this.persist();
  }
}

export const store = new Store();
