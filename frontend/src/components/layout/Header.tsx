import React from 'react';
import type { Project } from '../../types';
import {
  Code2,
  FolderGit2,
  Cpu,
  Layers,
  Wrench,
  Settings,
  RefreshCw,
  Plus,
} from 'lucide-react';

interface HeaderProps {
  projects: Project[];
  activeProject: Project | null;
  onSelectProject: (p: Project) => void;
  onOpenNewProjectModal: () => void;
  onOpenSettingsModal: () => void;
  currentView: 'ide' | 'graph' | 'tools';
  onChangeView: (view: 'ide' | 'graph' | 'tools') => void;
  onReindex: () => void;
  isIndexing: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  projects,
  activeProject,
  onSelectProject,
  onOpenNewProjectModal,
  onOpenSettingsModal,
  currentView,
  onChangeView,
  onReindex,
  isIndexing
}) => {
  return (
    <header className="h-14 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md px-4 flex items-center justify-between select-none z-30">
      {/* Left: Brand & Project Selector */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-linear-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 ring-1 ring-blue-400/30">
            <Cpu className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-sm tracking-tight text-white">
              <span>Antigravity</span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono font-medium">
                AI Codebase
              </span>
            </div>
          </div>
        </div>

        <div className="h-5 w-px bg-slate-800" />

        {/* Project Switcher */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              aria-label="Active Project Selection"
              value={activeProject?.id || ''}
              onChange={(e) => {
                const found = projects.find((p) => p.id === e.target.value);
                if (found) onSelectProject(found);
              }}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs rounded-lg pl-8 pr-7 py-1.5 font-medium appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors"
            >
              {projects.length === 0 && <option value="">No projects loaded</option>}
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <FolderGit2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            onClick={onOpenNewProjectModal}
            className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg transition-colors font-medium cursor-pointer"
            title="Ingest new codebase"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ingest</span>
          </button>
        </div>
      </div>

      {/* Center: View Switcher */}
      <div className="flex items-center bg-slate-900/80 p-1 rounded-xl border border-slate-800/80">
        <button
          onClick={() => onChangeView('ide')}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer ${
            currentView === 'ide'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Code IDE</span>
        </button>

        <button
          onClick={() => onChangeView('graph')}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer ${
            currentView === 'graph'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Architecture Graph</span>
        </button>

        <button
          onClick={() => onChangeView('tools')}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer ${
            currentView === 'tools'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>AI Tools</span>
        </button>
      </div>

      {/* Right: Index Status & Settings */}
      <div className="flex items-center gap-3">
        {activeProject && (
          <div className="flex items-center gap-2">
            <button
              onClick={onReindex}
              disabled={isIndexing}
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeProject.isIndexed
                  ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-400 hover:bg-emerald-900/30'
                  : 'bg-amber-950/40 border-amber-800/40 text-amber-400 hover:bg-amber-900/30'
              }`}
              title="Click to re-index repository with Tree-sitter & Vectors"
            >
              <RefreshCw className={`w-3 h-3 ${isIndexing ? 'animate-spin text-blue-400' : ''}`} />
              <span>
                {isIndexing
                  ? 'Indexing AST...'
                  : activeProject.isIndexed
                  ? `${activeProject.stats?.totalSymbols || 0} Symbols Indexed`
                  : 'Not Indexed'}
              </span>
            </button>
          </div>
        )}

        <button
          onClick={onOpenSettingsModal}
          className="p-1.5 text-slate-400 hover:text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors cursor-pointer"
          title="Settings (Gemini API Key)"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
