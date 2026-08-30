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

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  children?: FileTreeNode[];
}

export interface OpenFileTab {
  path: string;
  name: string;
  content: string;
  isDirty?: boolean;
  language: string;
  highlightRange?: {
    startLine: number;
    endLine: number;
  };
}

export interface ASTSymbol {
  name: string;
  symbol_type: string;
  start_line: number;
  end_line: number;
  signature?: string;
  parent_scope?: string;
}

export interface Citation {
  file_path: string;
  start_line: number;
  end_line: number;
  snippet: string;
  symbol_name?: string;
  relevance_score?: number;
}

export interface ChatMessage {
  id: string;
  projectId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations?: Citation[];
  thought_steps?: string[];
  createdAt?: string;
  isStreaming?: boolean;
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'file' | 'directory' | 'module' | 'external';
  file_path: string;
  language?: string;
  lines?: number;
  symbols_count?: number;
  in_degree?: number;
  out_degree?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  label?: string;
}

export interface DependencyGraphData {
  project_id: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: {
    total_files: number;
    total_nodes: number;
    total_edges: number;
    circular_dependencies_count: number;
    circular_cycles: string[][];
    most_imported_files: GraphNode[];
  };
}
