import React, { useState } from 'react';
import type { FileTreeNode, ASTSymbol } from '../../types';
import {
  Folder,
  FolderOpen,
  FileCode,
  FileText,
  FileJson,
  Search,
  ChevronRight,
  ChevronDown,
  Layers,
  Box,
  Braces,
  Hash
} from 'lucide-react';

interface FileExplorerProps {
  tree: FileTreeNode[];
  activeFile: string | null;
  onSelectFile: (path: string) => void;
  symbols: ASTSymbol[];
  onJumpToLine: (line: number) => void;
}

const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
      return <FileCode className="w-4 h-4 text-blue-400 shrink-0" />;
    case 'js':
    case 'jsx':
      return <FileCode className="w-4 h-4 text-amber-400 shrink-0" />;
    case 'py':
      return <FileCode className="w-4 h-4 text-emerald-400 shrink-0" />;
    case 'json':
      return <FileJson className="w-4 h-4 text-amber-500 shrink-0" />;
    case 'md':
      return <FileText className="w-4 h-4 text-slate-400 shrink-0" />;
    case 'css':
    case 'scss':
      return <FileCode className="w-4 h-4 text-sky-400 shrink-0" />;
    case 'go':
      return <FileCode className="w-4 h-4 text-cyan-400 shrink-0" />;
    case 'rs':
      return <FileCode className="w-4 h-4 text-orange-400 shrink-0" />;
    default:
      return <FileText className="w-4 h-4 text-slate-400 shrink-0" />;
  }
};

export const FileExplorer: React.FC<FileExplorerProps> = ({
  tree,
  activeFile,
  onSelectFile,
  symbols,
  onJumpToLine
}) => {
  const [activeTab, setActiveTab] = useState<'files' | 'outline'>('files');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'src': true,
    'app': true,
  });

  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const renderTree = (nodes: FileTreeNode[], depth: number = 0) => {
    return nodes
      .filter((node) => {
        if (!searchTerm) return true;
        if (node.type === 'file') {
          return node.name.toLowerCase().includes(searchTerm.toLowerCase()) || node.path.toLowerCase().includes(searchTerm.toLowerCase());
        }
        return true;
      })
      .map((node) => {
        const isDir = node.type === 'directory';
        const isExpanded = expandedFolders[node.path] ?? false;
        const isActive = activeFile === node.path;

        return (
          <div key={node.path} className="select-none">
            <div
              onClick={() => {
                if (isDir) {
                  toggleFolder(node.path);
                } else {
                  onSelectFile(node.path);
                }
              }}
              style={{ paddingLeft: `${depth * 14 + 10}px` }}
              className={`flex items-center gap-1.5 py-1 pr-2 text-xs font-mono cursor-pointer rounded-md transition-colors ${
                isActive
                  ? 'bg-blue-600/20 text-blue-300 font-medium'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              {isDir ? (
                <>
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  {isExpanded ? (
                    <FolderOpen className="w-4 h-4 text-blue-400 shrink-0" />
                  ) : (
                    <Folder className="w-4 h-4 text-blue-400/80 shrink-0" />
                  )}
                  <span className="truncate text-slate-200">{node.name}</span>
                </>
              ) : (
                <>
                  <span className="w-3.5 shrink-0" />
                  {getFileIcon(node.name)}
                  <span className="truncate">{node.name}</span>
                </>
              )}
            </div>

            {isDir && isExpanded && node.children && (
              <div>{renderTree(node.children, depth + 1)}</div>
            )}
          </div>
        );
      });
  };

  return (
    <div className="h-full flex flex-col bg-slate-950/60 border-r border-slate-800/80 w-full select-none">
      {/* Tab Switcher */}
      <div className="flex border-b border-slate-800/80 bg-slate-900/40">
        <button
          onClick={() => setActiveTab('files')}
          className={`flex-1 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-all ${
            activeTab === 'files'
              ? 'border-blue-500 text-blue-400 bg-slate-900/60'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Folder className="w-3.5 h-3.5" />
          <span>Explorer</span>
        </button>

        <button
          onClick={() => setActiveTab('outline')}
          className={`flex-1 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-all ${
            activeTab === 'outline'
              ? 'border-blue-500 text-blue-400 bg-slate-900/60'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Braces className="w-3.5 h-3.5" />
          <span>AST Outline</span>
        </button>
      </div>

      {activeTab === 'files' ? (
        <>
          {/* File Search */}
          <div className="p-2 border-b border-slate-800/60">
            <div className="relative">
              <input
                type="text"
                placeholder="Search files..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-900/90 border border-slate-800 rounded-lg pl-7 pr-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Tree View */}
          <div className="flex-1 overflow-y-auto py-1 px-1">
            {tree.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No files found in workspace.
              </div>
            ) : (
              renderTree(tree)
            )}
          </div>
        </>
      ) : (
        /* AST Outline View */
        <div className="flex-1 overflow-y-auto p-2">
          <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 mb-2 px-1">
            {activeFile ? activeFile.split('/').pop() : 'No active file'}
          </div>

          {symbols.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">
              No AST symbols parsed for this file.
            </div>
          ) : (
            <div className="space-y-1">
              {symbols.map((sym, idx) => (
                <div
                  key={idx}
                  onClick={() => onJumpToLine(sym.start_line)}
                  className="flex items-center justify-between p-1.5 rounded-md hover:bg-slate-800/60 cursor-pointer text-xs transition-colors group"
                >
                  <div className="flex items-center gap-2 truncate">
                    {sym.symbol_type === 'class' ? (
                      <Box className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    ) : sym.symbol_type === 'interface' ? (
                      <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    ) : (
                      <Braces className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    )}
                    <span className="font-mono text-slate-200 group-hover:text-blue-300 truncate">
                      {sym.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 flex items-center gap-0.5">
                    <Hash className="w-2.5 h-2.5" />
                    {sym.start_line}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
