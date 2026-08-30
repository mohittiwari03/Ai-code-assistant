import type { Project, FileTreeNode, DependencyGraphData, Citation } from '../types';

const getApiBase = (): string => {
  const envBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (!envBase) return '/api';
  return envBase.endsWith('/api') ? envBase : `${envBase.replace(/\/+$/, '')}/api`;
};

const API_BASE = getApiBase();


export class ApiService {
  public static getApiKey(): string {
    return localStorage.getItem('gemini_api_key') || '';
  }

  public static setApiKey(key: string): void {
    localStorage.setItem('gemini_api_key', key);
  }

  private static getHeaders(): HeadersInit {
    const key = this.getApiKey();
    return {
      'Content-Type': 'application/json',
      ...(key ? { 'x-gemini-key': key } : {}),
    };
  }

  // Projects
  public static async getProjects(): Promise<Project[]> {
    const res = await fetch(`${API_BASE}/projects`);
    if (!res.ok) throw new Error('Failed to fetch projects');
    return res.json();
  }

  public static async getProject(id: string): Promise<Project> {
    const res = await fetch(`${API_BASE}/projects/${id}`);
    if (!res.ok) throw new Error('Failed to fetch project');
    return res.json();
  }

  public static async getFileTree(projectId: string): Promise<FileTreeNode[]> {
    const res = await fetch(`${API_BASE}/projects/${projectId}/tree`);
    if (!res.ok) throw new Error('Failed to fetch file tree');
    return res.json();
  }

  public static async getFileContent(projectId: string, filePath: string): Promise<{ path: string; content: string; size: number }> {
    const res = await fetch(`${API_BASE}/projects/${projectId}/file?path=${encodeURIComponent(filePath)}`);
    if (!res.ok) throw new Error('Failed to fetch file content');
    return res.json();
  }

  public static async saveFileContent(projectId: string, filePath: string, content: string): Promise<void> {
    const res = await fetch(`${API_BASE}/projects/${projectId}/file`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ path: filePath, content }),
    });
    if (!res.ok) throw new Error('Failed to save file');
  }

  // Repo Management
  public static async openLocalFolder(folderPath: string, name?: string): Promise<{ success: boolean; project: Project }> {
    const res = await fetch(`${API_BASE}/repos/local`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ folderPath, name }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to access local folder' }));
      throw new Error(err.details || err.error || 'Failed to access local folder');
    }
    return res.json();
  }

  public static async uploadFolder(files: File[], paths: string[], name?: string): Promise<{ success: boolean; project: Project }> {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    formData.append('paths', JSON.stringify(paths));
    if (name) formData.append('name', name);

    const res = await fetch(`${API_BASE}/repos/upload-folder`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Folder upload failed' }));
      throw new Error(err.details || err.error || 'Folder upload failed');
    }
    return res.json();
  }

  public static async cloneRepo(repoUrl: string, name?: string): Promise<{ success: boolean; project: Project }> {
    const res = await fetch(`${API_BASE}/repos/clone`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ repoUrl, name }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Clone failed' }));
      throw new Error(err.details || err.error || 'Clone failed');
    }
    return res.json();
  }

  public static async uploadZip(file: File, name?: string): Promise<{ success: boolean; project: Project }> {
    const formData = new FormData();
    formData.append('file', file);
    if (name) formData.append('name', name);

    const res = await fetch(`${API_BASE}/repos/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload zip');
    return res.json();
  }

  public static async loadSampleProject(): Promise<{ success: boolean; project: Project }> {
    const res = await fetch(`${API_BASE}/repos/sample`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to create sample demo project');
    return res.json();
  }

  public static async indexProject(projectId: string): Promise<{ success: boolean; stats: any }> {
    const res = await fetch(`${API_BASE}/repos/${projectId}/index`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Indexing failed');
    return res.json();
  }

  // Dependency Graph & Symbols
  public static async getDependencyGraph(projectId: string): Promise<DependencyGraphData> {
    const res = await fetch(`${API_BASE}/tools/${projectId}/graph`);
    if (!res.ok) throw new Error('Failed to fetch dependency graph');
    return res.json();
  }

  public static async getSymbols(projectId: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/tools/${projectId}/symbols`);
    if (!res.ok) return [];
    return res.json();
  }

  // AI Tools
  public static async runBugScan(projectId: string, filePath?: string, codeContent?: string): Promise<{ analysis: string }> {
    const res = await fetch(`${API_BASE}/tools/bugs`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ project_id: projectId, file_path: filePath, code_content: codeContent }),
    });
    if (!res.ok) throw new Error('Bug scan failed');
    return res.json();
  }

  public static async generateTests(projectId: string, filePath: string, codeSnippet?: string, framework?: string): Promise<{ tests: string }> {
    const res = await fetch(`${API_BASE}/tools/tests`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ project_id: projectId, file_path: filePath, code_snippet: codeSnippet, test_framework: framework }),
    });
    if (!res.ok) throw new Error('Test generation failed');
    return res.json();
  }

  public static async refactorCode(projectId: string, filePath: string, codeSnippet: string, instruction?: string): Promise<{ refactored: string }> {
    const res = await fetch(`${API_BASE}/tools/refactor`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ project_id: projectId, file_path: filePath, code_snippet: codeSnippet, instruction }),
    });
    if (!res.ok) throw new Error('Refactoring failed');
    return res.json();
  }

  // Chat Streaming SSE
  public static async streamChat(
    projectId: string,
    query: string,
    activeFile?: string,
    selectedCode?: string,
    callbacks?: {
      onThought?: (thought: string) => void;
      onChunk?: (chunk: string) => void;
      onCitation?: (citation: Citation) => void;
      onDone?: (citations: Citation[]) => void;
      onError?: (error: Error) => void;
    }
  ): Promise<void> {
    try {
      const response = await fetch(`${API_BASE}/chat/stream`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          projectId,
          query,
          activeFile,
          selectedCode,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Chat stream failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            try {
              const payload = JSON.parse(trimmed.replace('data: ', ''));
              if (payload.type === 'thought' && callbacks?.onThought) {
                callbacks.onThought(payload.data);
              } else if (payload.type === 'chunk' && callbacks?.onChunk) {
                callbacks.onChunk(payload.data);
              } else if (payload.type === 'citation' && callbacks?.onCitation) {
                callbacks.onCitation(payload.data);
              } else if (payload.type === 'done' && callbacks?.onDone) {
                callbacks.onDone(payload.citations || []);
              }
            } catch (e) {
              console.warn('Error parsing SSE event chunk:', e);
            }
          }
        }
      }
    } catch (err: any) {
      if (callbacks?.onError) {
        callbacks.onError(err);
      } else {
        throw err;
      }
    }
  }

  public static async saveAssistantMessage(projectId: string, content: string, citations?: Citation[], thoughtSteps?: string[]): Promise<void> {
    await fetch(`${API_BASE}/chat/${projectId}/save-assistant-msg`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ content, citations, thought_steps: thoughtSteps }),
    });
  }
}
