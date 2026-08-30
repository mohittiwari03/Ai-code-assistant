import React, { useState, useEffect } from 'react';
import type { DependencyGraphData, GraphNode } from '../../types';
import { ApiService } from '../../services/api';
import {
  Layers,
  ArrowRight,
  AlertTriangle,
  FileCode,
  Box,
  RefreshCw,
  Search,
  ExternalLink,
  GitFork,
  CheckCircle2
} from 'lucide-react';

interface ArchitectureVisualizerProps {
  projectId: string;
  onOpenFile: (filePath: string) => void;
}

export const ArchitectureVisualizer: React.FC<ArchitectureVisualizerProps> = ({
  projectId,
  onOpenFile,
}) => {
  const [graphData, setGraphData] = useState<DependencyGraphData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  const fetchGraph = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await ApiService.getDependencyGraph(projectId);
      setGraphData(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dependency graph. Index the repository first.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchGraph();
    }
  }, [projectId]);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 text-slate-400 p-8">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mb-3" />
        <p className="text-sm font-medium">Analyzing AST imports and building dependency graph...</p>
      </div>
    );
  }

  if (error || !graphData) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 text-slate-400 p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-3">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-200 mb-1">Architecture Graph Not Ready</h3>
        <p className="text-xs text-slate-500 max-w-sm mb-4">
          {error || 'The codebase needs to be indexed to generate the module dependency graph.'}
        </p>
        <button
          onClick={fetchGraph}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Analysis</span>
        </button>
      </div>
    );
  }

  const filteredNodes = graphData.nodes.filter(
    (n) =>
      n.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.file_path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getConnectedEdges = (nodeId: string) => {
    const outgoing = graphData.edges.filter((e) => e.source === nodeId);
    const incoming = graphData.edges.filter((e) => e.target === nodeId);
    return { outgoing, incoming };
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden select-none">
      {/* Top Bar Stats */}
      <div className="h-14 border-b border-slate-800/80 bg-slate-900/40 px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold text-slate-200">Architecture & Dependency Explorer</span>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
            <span>
              Files: <b className="text-white">{graphData.stats.total_files}</b>
            </span>
            <span>
              Modules: <b className="text-white">{graphData.stats.total_nodes}</b>
            </span>
            <span>
              Import Edges: <b className="text-white">{graphData.stats.total_edges}</b>
            </span>
            {graphData.stats.circular_dependencies_count > 0 ? (
              <span className="flex items-center gap-1 text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/50">
                <AlertTriangle className="w-3 h-3" />
                {graphData.stats.circular_dependencies_count} Circular Cycles
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/50">
                <CheckCircle2 className="w-3 h-3" />
                No Circular Dependencies
              </span>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative w-64">
          <input
            type="text"
            placeholder="Search module or file..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Main Grid View of Modules */}
      <div className="flex-1 flex overflow-hidden">
        {/* Node Grid */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredNodes.map((node) => {
            const isSelected = selectedNode?.id === node.id;
            const { outgoing, incoming } = getConnectedEdges(node.id);

            return (
              <div
                key={node.id}
                onClick={() => setSelectedNode(node)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-blue-950/40 border-blue-500 shadow-lg shadow-blue-500/10'
                    : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 truncate">
                      {node.type === 'file' ? (
                        <FileCode className="w-4 h-4 text-blue-400 shrink-0" />
                      ) : (
                        <Box className="w-4 h-4 text-purple-400 shrink-0" />
                      )}
                      <span className="font-mono text-xs font-bold text-slate-200 truncate">
                        {node.label}
                      </span>
                    </div>
                    {node.language && (
                      <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        {node.language}
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] font-mono text-slate-500 truncate mb-3">
                    {node.file_path || 'External Package'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <div className="flex items-center gap-3">
                    <span title="In-degree (imported by)">
                      In: <b className="text-slate-200">{incoming.length}</b>
                    </span>
                    <span title="Out-degree (imports)">
                      Out: <b className="text-slate-200">{outgoing.length}</b>
                    </span>
                  </div>

                  {node.type === 'file' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenFile(node.file_path);
                      }}
                      className="flex items-center gap-1 text-blue-400 hover:text-blue-300 transition-colors"
                      title="Open file in Code IDE"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Node Details Drawer */}
        {selectedNode && (
          <div className="w-80 border-l border-slate-800/80 bg-slate-950/80 p-5 overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Module Details
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/40">
                  {selectedNode.type}
                </span>
              </div>

              <div className="space-y-3 font-mono text-xs text-slate-300">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Path</div>
                  <div className="break-all font-semibold text-slate-200">
                    {selectedNode.file_path || selectedNode.id}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Total Lines</div>
                    <div className="font-bold text-white">{selectedNode.lines || 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">AST Symbols</div>
                    <div className="font-bold text-white">{selectedNode.symbols_count || 0}</div>
                  </div>
                </div>

                {/* Connected Dependencies */}
                {(() => {
                  const { outgoing, incoming } = getConnectedEdges(selectedNode.id);
                  return (
                    <div className="pt-3 border-t border-slate-800 space-y-3">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase mb-1.5">
                          Dependencies (Imports {outgoing.length})
                        </div>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {outgoing.length === 0 ? (
                            <div className="text-slate-600 text-[11px]">No dependencies</div>
                          ) : (
                            outgoing.map((e) => (
                              <div
                                key={e.id}
                                className="p-1.5 rounded bg-slate-900 border border-slate-800 text-[11px] flex items-center justify-between truncate"
                              >
                                <span className="truncate">{e.target.split('/').pop()}</span>
                                <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-500 uppercase mb-1.5">
                          Dependents (Imported by {incoming.length})
                        </div>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {incoming.length === 0 ? (
                            <div className="text-slate-600 text-[11px]">None</div>
                          ) : (
                            incoming.map((e) => (
                              <div
                                key={e.id}
                                className="p-1.5 rounded bg-slate-900 border border-slate-800 text-[11px] flex items-center justify-between truncate"
                              >
                                <span className="truncate">{e.source.split('/').pop()}</span>
                                <GitFork className="w-3 h-3 text-slate-500 shrink-0" />
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {selectedNode.type === 'file' && (
              <button
                onClick={() => onOpenFile(selectedNode.file_path)}
                className="w-full mt-6 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-600/20"
              >
                <FileCode className="w-4 h-4" />
                <span>Open File in Editor</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
