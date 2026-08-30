import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { store, Project } from '../services/store.js';
import { config } from '../config/index.js';

const router = Router();

// Helper to build recursive file tree
export interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  children?: FileTreeNode[];
}

function buildFileTree(dirPath: string, rootDir: string): FileTreeNode[] {
  const items: FileTreeNode[] = [];
  if (!fs.existsSync(dirPath)) return items;

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const IGNORED = new Set(['.git', 'node_modules', 'venv', '__pycache__', 'dist', 'build', '.next', '.vscode', '.idea']);

  for (const entry of entries) {
    if (IGNORED.has(entry.name)) continue;

    const fullPath = path.join(dirPath, entry.name);
    const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      items.push({
        name: entry.name,
        path: relPath,
        type: 'directory',
        children: buildFileTree(fullPath, rootDir),
      });
    } else {
      const stat = fs.statSync(fullPath);
      items.push({
        name: entry.name,
        path: relPath,
        type: 'file',
        size: stat.size,
      });
    }
  }

  return items.sort((a, b) => {
    if (a.type === b.type) return a.name.localeCompare(b.name);
    return a.type === 'directory' ? -1 : 1;
  });
}

// GET /api/projects
router.get('/', (_req: Request, res: Response) => {
  const projects = store.getProjects();
  res.json(projects);
});

// POST /api/projects
router.post('/', (req: Request, res: Response) => {
  const { name, description, repoUrl } = req.body;
  const id = uuidv4().substring(0, 8);
  const projectPath = path.join(config.reposDir, id);
  fs.mkdirSync(projectPath, { recursive: true });

  const newProject: Project = {
    id,
    name: name || `Project-${id}`,
    description: description || 'Codebase project',
    repoUrl,
    path: projectPath,
    createdAt: new Date().toISOString(),
    isIndexed: false,
  };

  store.saveProject(newProject);
  res.status(201).json(newProject);
});

// GET /api/projects/:id
router.get('/:id', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const project = store.getProject(id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json(project);
});

// GET /api/projects/:id/tree
router.get('/:id/tree', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const project = store.getProject(id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  const tree = buildFileTree(project.path, project.path);
  res.json(tree);
});

// GET /api/projects/:id/file?path=src/auth/jwt.ts
router.get('/:id/file', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const project = store.getProject(id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const filePath = req.query.path as string;
  if (!filePath) {
    return res.status(400).json({ error: 'File path query parameter required' });
  }

  const safePath = path.normalize(path.join(project.path, filePath));
  if (!safePath.startsWith(path.normalize(project.path))) {
    return res.status(403).json({ error: 'Access denied outside project path' });
  }

  if (!fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
    return res.status(404).json({ error: 'File not found' });
  }

  try {
    const content = fs.readFileSync(safePath, 'utf-8');
    res.json({
      path: filePath,
      content,
      size: fs.statSync(safePath).size,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to read file', details: err.message });
  }
});

// PUT /api/projects/:id/file
router.put('/:id/file', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const project = store.getProject(id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const { path: filePath, content } = req.body;
  if (!filePath || content === undefined) {
    return res.status(400).json({ error: 'Path and content required' });
  }

  const safePath = path.normalize(path.join(project.path, filePath));
  if (!safePath.startsWith(path.normalize(project.path))) {
    return res.status(403).json({ error: 'Access denied' });
  }

  fs.mkdirSync(path.dirname(safePath), { recursive: true });
  fs.writeFileSync(safePath, content, 'utf-8');
  res.json({ success: true, path: filePath });
});

// DELETE /api/projects/:id
router.delete('/:id', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const project = store.getProject(id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  try {
    if (fs.existsSync(project.path)) {
      fs.rmSync(project.path, { recursive: true, force: true });
    }
    store.deleteProject(project.id);
    res.json({ success: true, id: project.id });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete project', details: err.message });
  }
});

export default router;
