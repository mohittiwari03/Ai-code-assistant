import React, { useState } from 'react';
import { ApiService } from '../../services/api';
import type { Project } from '../../types';
import {
  X,
  FolderTree,
  GitBranch,
  Upload,
  Sparkles,
  RefreshCw,
  FolderGit2,
  AlertCircle,
  HardDrive,
  FolderSearch
} from 'lucide-react';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated: (project: Project) => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  onClose,
  onProjectCreated,
}) => {
  const [tab, setTab] = useState<'device' | 'github' | 'upload' | 'sample'>('device');
  const [folderPath, setFolderPath] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [projectName, setProjectName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [deviceFiles, setDeviceFiles] = useState<FileList | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // 1. Local Device Folder Path Linking
  const handleOpenLocalFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderPath.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await ApiService.openLocalFolder(folderPath.trim(), projectName.trim() || undefined);
      onProjectCreated(res.project);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to open local device folder. Verify the path exists.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Browser Folder Picker Upload
  const handleFolderUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceFiles || deviceFiles.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const fileList: File[] = Array.from(deviceFiles);
      const paths: string[] = fileList.map((f: any) => f.webkitRelativePath || f.name);
      const res = await ApiService.uploadFolder(fileList, paths, projectName.trim() || undefined);
      onProjectCreated(res.project);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to upload device folder.');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. GitHub Clone
  const handleClone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await ApiService.cloneRepo(repoUrl.trim(), projectName.trim() || undefined);
      onProjectCreated(res.project);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to clone repository');
    } finally {
      setIsLoading(false);
    }
  };

  // 4. ZIP Upload
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await ApiService.uploadZip(file, projectName.trim() || undefined);
      onProjectCreated(res.project);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to upload zip archive');
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Sample Demo
  const handleSample = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await ApiService.loadSampleProject();
      onProjectCreated(res.project);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to load sample project');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 select-none">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <FolderGit2 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-100">Ingest Codebase</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/30 text-xs">
          <button
            onClick={() => setTab('device')}
            className={`flex-1 py-2.5 font-medium flex items-center justify-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              tab === 'device'
                ? 'border-blue-500 text-blue-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Device Folder</span>
          </button>
          <button
            onClick={() => setTab('github')}
            className={`flex-1 py-2.5 font-medium flex items-center justify-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              tab === 'github'
                ? 'border-blue-500 text-blue-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>GitHub URL</span>
          </button>
          <button
            onClick={() => setTab('upload')}
            className={`flex-1 py-2.5 font-medium flex items-center justify-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              tab === 'upload'
                ? 'border-blue-500 text-blue-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload ZIP</span>
          </button>
          <button
            onClick={() => setTab('sample')}
            className={`flex-1 py-2.5 font-medium flex items-center justify-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              tab === 'sample'
                ? 'border-blue-500 text-blue-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sample Demo</span>
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-800/50 text-xs text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* TAB: Device Project Folder */}
          {tab === 'device' && (
            <div className="space-y-4">
              {/* Option 1: Direct path */}
              <form onSubmit={handleOpenLocalFolder} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>Local Directory Path on Device</span>
                    <span className="text-[10px] text-slate-500 font-normal">Absolute path on host</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. C:\AI-ML\ai-code-assistant or /Users/name/my-app"
                      value={folderPath}
                      onChange={(e) => setFolderPath(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                    />
                    <FolderTree className="w-4 h-4 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Project Alias (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Local Codebase"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !folderPath.trim()}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Reading & Indexing AST...</span>
                    </>
                  ) : (
                    <span>Open & Index Local Folder</span>
                  )}
                </button>
              </form>

              <div className="relative flex py-1 items-center">
                <div className="grow border-t border-slate-800"></div>
                <span className="shrink mx-3 text-[10px] uppercase font-semibold text-slate-500">Or choose folder via file picker</span>
                <div className="grow border-t border-slate-800"></div>
              </div>

              {/* Option 2: Browser Directory Picker */}
              <form onSubmit={handleFolderUpload} className="space-y-3">
                <div className="p-3.5 border border-dashed border-slate-700 hover:border-blue-500/60 rounded-xl bg-slate-950/40 text-center transition-colors">
                  <FolderSearch className="w-6 h-6 text-blue-400 mx-auto mb-1.5 opacity-80" />
                  <p className="text-xs text-slate-300 mb-2">Select folder from your computer</p>
                  <input
                    type="file"
                    // @ts-ignore
                    webkitdirectory="true"
                    // @ts-ignore
                    directory="true"
                    multiple
                    onChange={(e) => setDeviceFiles(e.target.files)}
                    className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                  />
                  {deviceFiles && deviceFiles.length > 0 && (
                    <div className="mt-2 text-[11px] text-emerald-400 font-mono">
                      ✓ Selected {deviceFiles.length} files from {deviceFiles[0].webkitRelativePath.split('/')[0]}
                    </div>
                  )}
                </div>

                {deviceFiles && deviceFiles.length > 0 && (
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading & Indexing...</span>
                      </>
                    ) : (
                      <span>Upload & Index Selected Folder</span>
                    )}
                  </button>
                )}
              </form>
            </div>
          )}

          {/* TAB: GitHub Clone */}
          {tab === 'github' && (
            <form onSubmit={handleClone} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  GitHub Repository URL
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://github.com/owner/repository"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Project Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. My Repo"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || !repoUrl.trim()}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Cloning & Indexing...</span>
                  </>
                ) : (
                  <span>Clone & Ingest Repository</span>
                )}
              </button>
            </form>
          )}

          {/* TAB: Upload ZIP */}
          {tab === 'upload' && (
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Select Codebase ZIP Archive
                </label>
                <input
                  type="file"
                  accept=".zip"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 file:mr-3 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-xs file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Project Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Uploaded Codebase"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || !file}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Extracting & Indexing...</span>
                  </>
                ) : (
                  <span>Upload & Ingest ZIP</span>
                )}
              </button>
            </form>
          )}

          {/* TAB: Sample Demo */}
          {tab === 'sample' && (
            <div className="space-y-4 text-center">
              <p className="text-xs text-slate-400">
                Load a pre-configured multi-tier TypeScript & Node.js Authentication Microservice to instantly test AST search, Monaco citation jumping, architecture graphs, and bug scanning.
              </p>

              <button
                onClick={handleSample}
                disabled={isLoading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading Demo...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Load Auth Microservice Demo</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
