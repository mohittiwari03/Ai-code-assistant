import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { GitService } from '../services/gitService.js';
import { AIClient } from '../services/aiClient.js';
import { store, Project } from '../services/store.js';
import { config } from '../config/index.js';

const router = Router();
const upload = multer({ dest: path.join(config.dataDir, 'uploads') });

// POST /api/repos/local (Link an existing folder directly on the host device)
router.post('/local', async (req: Request, res: Response) => {
  const { folderPath, name } = req.body;
  if (!folderPath) {
    return res.status(400).json({ error: 'folderPath is required' });
  }

  const normalizedPath = path.resolve(folderPath.trim());
  if (!fs.existsSync(normalizedPath)) {
    return res.status(400).json({ error: `Directory not found on device: ${folderPath}` });
  }

  const stat = fs.statSync(normalizedPath);
  if (!stat.isDirectory()) {
    return res.status(400).json({ error: `Specified path is not a directory: ${folderPath}` });
  }

  const projectId = uuidv4().substring(0, 8);
  const derivedName = name || path.basename(normalizedPath) || `local-${projectId}`;
  const apiKey = (req.headers['x-gemini-key'] as string) || '';

  try {
    const project: Project = {
      id: projectId,
      name: derivedName,
      description: `Local Device Folder: ${normalizedPath}`,
      path: normalizedPath,
      createdAt: new Date().toISOString(),
      isIndexed: false,
    };

    // Auto-index the local folder
    try {
      const indexResult = await AIClient.indexRepo(projectId, normalizedPath, apiKey);
      project.isIndexed = true;
      project.stats = {
        totalFiles: indexResult.total_files,
        totalChunks: indexResult.total_chunks,
        totalSymbols: indexResult.total_symbols,
        languages: indexResult.languages,
      };
    } catch (indexErr: any) {
      console.warn(`Initial local index warning: ${indexErr.message}`);
    }

    store.saveProject(project);
    res.status(201).json({ success: true, project });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to access local device folder', details: err.message });
  }
});

// POST /api/repos/clone
router.post('/clone', async (req: Request, res: Response) => {
  const { repoUrl, name } = req.body;
  if (!repoUrl) {
    return res.status(400).json({ error: 'repoUrl is required' });
  }

  const projectId = uuidv4().substring(0, 8);
  const derivedName = name || repoUrl.split('/').pop()?.replace(/\.git$/, '') || `repo-${projectId}`;

  try {
    const targetDir = await GitService.cloneRepo(repoUrl, projectId);

    const project: Project = {
      id: projectId,
      name: derivedName,
      description: `Cloned from ${repoUrl}`,
      repoUrl,
      path: targetDir,
      createdAt: new Date().toISOString(),
      isIndexed: false,
    };
    store.saveProject(project);

    res.status(201).json({ success: true, project });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to clone repository', details: err.message });
  }
});

// POST /api/repos/upload (ZIP upload)
router.post('/upload', upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'ZIP file required' });
  }

  const projectId = uuidv4().substring(0, 8);
  const name = req.body.name || req.file.originalname.replace(/\.zip$/i, '') || `upload-${projectId}`;

  try {
    const targetDir = GitService.extractZip(req.file.path, projectId);
    fs.unlinkSync(req.file.path); // cleanup uploaded temp zip

    const project: Project = {
      id: projectId,
      name,
      description: `Uploaded ZIP: ${req.file.originalname}`,
      path: targetDir,
      createdAt: new Date().toISOString(),
      isIndexed: false,
    };
    store.saveProject(project);

    res.status(201).json({ success: true, project });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to extract zip file', details: err.message });
  }
});

// POST /api/repos/upload-folder (Multi-file webkitdirectory folder upload)
router.post('/upload-folder', upload.array('files', 1000), (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) {
    return res.status(400).json({ error: 'No files provided' });
  }

  const pathsRaw = req.body.paths;
  const relativePaths: string[] = Array.isArray(pathsRaw) ? pathsRaw : JSON.parse(pathsRaw || '[]');
  const projectId = uuidv4().substring(0, 8);
  const targetDir = path.join(config.reposDir, projectId);
  fs.mkdirSync(targetDir, { recursive: true });

  const name = req.body.name || (relativePaths[0] ? relativePaths[0].split('/')[0] : `folder-${projectId}`);

  try {
    files.forEach((file, index) => {
      const relPath = relativePaths[index] || file.originalname;
      const destPath = path.join(targetDir, relPath);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.copyFileSync(file.path, destPath);
      fs.unlinkSync(file.path);
    });

    const project: Project = {
      id: projectId,
      name,
      description: `Uploaded Device Folder: ${name}`,
      path: targetDir,
      createdAt: new Date().toISOString(),
      isIndexed: false,
    };
    store.saveProject(project);

    res.status(201).json({ success: true, project });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to process folder upload', details: err.message });
  }
});

// POST /api/repos/sample (Instantly generate a sample codebase for testing)
router.post('/sample', (_req: Request, res: Response) => {
  const projectId = uuidv4().substring(0, 8);
  const targetDir = GitService.createSampleProject(projectId);

  const project: Project = {
    id: projectId,
    name: 'Auth-Microservice-Demo',
    description: 'Sample TypeScript auth microservice with JWT, services, and models',
    path: targetDir,
    createdAt: new Date().toISOString(),
    isIndexed: false,
  };
  store.saveProject(project);

  res.status(201).json({ success: true, project });
});

// POST /api/repos/:id/index
router.post('/:id/index', async (req: Request, res: Response) => {
  const projectId = String(req.params.id);
  const project = store.getProject(projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const apiKey = (req.headers['x-gemini-key'] as string) || '';

  try {
    const indexResult = await AIClient.indexRepo(project.id, project.path, apiKey);

    project.isIndexed = true;
    project.stats = {
      totalFiles: indexResult.total_files,
      totalChunks: indexResult.total_chunks,
      totalSymbols: indexResult.total_symbols,
      languages: indexResult.languages,
    };
    store.saveProject(project);

    res.json({ success: true, stats: project.stats });
  } catch (err: any) {
    res.status(500).json({ error: 'Indexing failed', details: err.message });
  }
});

export default router;
