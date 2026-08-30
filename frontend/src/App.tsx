import { useState, useEffect, useRef } from 'react';
import { Header } from './components/layout/Header';
import { FileExplorer } from './components/explorer/FileExplorer';
import { MonacoCodeEditor } from './components/editor/MonacoCodeEditor';
import { ChatPanel } from './components/chat/ChatPanel';
import { ArchitectureVisualizer } from './components/graph/ArchitectureVisualizer';
import { AIToolsSuite } from './components/tools/AIToolsSuite';
import { NewProjectModal } from './components/modals/NewProjectModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { ApiService } from './services/api';
import type { Project, FileTreeNode, OpenFileTab, ASTSymbol, Citation, ChatMessage } from './types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([]);
  const [openTabs, setOpenTabs] = useState<OpenFileTab[]>([]);
  const [activeTabPath, setActiveTabPath] = useState<string | null>(null);
  const [allParsedFiles, setAllParsedFiles] = useState<any[]>([]);
  const [symbols, setSymbols] = useState<ASTSymbol[]>([]);
  const [selectedEditorText, setSelectedEditorText] = useState<string | null>(null);

  // Adjustable Pane Widths & Collapse States
  const [leftWidth, setLeftWidth] = useState<number>(260);
  const [rightWidth, setRightWidth] = useState<number>(380);
  const [isLeftCollapsed, setIsLeftCollapsed] = useState<boolean>(false);
  const [isRightCollapsed, setIsRightCollapsed] = useState<boolean>(false);
  const isDraggingLeft = useRef(false);
  const isDraggingRight = useRef(false);

  // Views & Modals
  const [currentView, setCurrentView] = useState<'ide' | 'graph' | 'tools'>('ide');
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isIndexing, setIsIndexing] = useState(false);

  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  // 1. Initial Load: Fetch Projects (or create sample if none)
  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const list = await ApiService.getProjects();
      if (list.length === 0) {
        // Automatically create sample demo project
        const demo = await ApiService.loadSampleProject();
        setProjects([demo.project]);
        setActiveProject(demo.project);
      } else {
        setProjects(list);
        setActiveProject(list[0]);
      }
    } catch (err) {
      console.error('Error loading projects:', err);
    }
  };

  // 2. When active project changes, load tree, symbols, and index if needed
  useEffect(() => {
    if (!activeProject) return;

    loadProjectTree(activeProject.id);
    loadProjectSymbols(activeProject.id);
    setOpenTabs([]);
    setActiveTabPath(null);

    // Auto-index if not yet indexed
    if (!activeProject.isIndexed) {
      triggerIndex(activeProject.id);
    }
  }, [activeProject?.id]);

  // Update symbols whenever activeTabPath or allParsedFiles changes
  useEffect(() => {
    if (activeTabPath && allParsedFiles.length > 0) {
      const match = allParsedFiles.find((p: any) => p.file_path === activeTabPath);
      setSymbols(match?.symbols || []);
    } else {
      setSymbols([]);
    }
  }, [activeTabPath, allParsedFiles]);

  // Global mouse move and up listeners for adjustable panes
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingLeft.current) {
        const newWidth = Math.min(Math.max(e.clientX, 160), 550);
        setLeftWidth(newWidth);
        if (isLeftCollapsed && newWidth > 170) {
          setIsLeftCollapsed(false);
        }
      } else if (isDraggingRight.current) {
        const newWidth = Math.min(Math.max(window.innerWidth - e.clientX, 260), 750);
        setRightWidth(newWidth);
        if (isRightCollapsed && newWidth > 270) {
          setIsRightCollapsed(false);
        }
      }
    };

    const handleMouseUp = () => {
      if (isDraggingLeft.current || isDraggingRight.current) {
        isDraggingLeft.current = false;
        isDraggingRight.current = false;
        document.body.style.cursor = 'default';
        document.body.style.userSelect = 'auto';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isLeftCollapsed, isRightCollapsed]);

  const startDraggingLeft = (e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingLeft.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const startDraggingRight = (e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingRight.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const loadProjectTree = async (projectId: string) => {
    try {
      const tree = await ApiService.getFileTree(projectId);
      setFileTree(tree);

      // Auto-open first source file
      const findFirstFile = (nodes: FileTreeNode[]): string | null => {
        for (const n of nodes) {
          if (n.type === 'file') return n.path;
          if (n.children) {
            const f = findFirstFile(n.children);
            if (f) return f;
          }
        }
        return null;
      };

      const firstFile = findFirstFile(tree);
      if (firstFile) {
        handleOpenFile(firstFile);
      }
    } catch (err) {
      console.error('Error loading file tree:', err);
    }
  };

  const loadProjectSymbols = async (projectId: string) => {
    try {
      const allParsed = await ApiService.getSymbols(projectId);
      setAllParsedFiles(allParsed);
    } catch (err) {
      console.warn('Symbols not ready yet');
    }
  };

  const triggerIndex = async (projectId: string) => {
    setIsIndexing(true);
    try {
      const res = await ApiService.indexProject(projectId);
      if (activeProject) {
        setActiveProject({ ...activeProject, isIndexed: true, stats: res.stats });
      }
      loadProjectSymbols(projectId);
    } catch (err) {
      console.error('Indexing failed:', err);
    } finally {
      setIsIndexing(false);
    }
  };

  // 3. File Operations
  const handleOpenFile = async (filePath: string, highlightRange?: { startLine: number; endLine: number }) => {
    if (!activeProject) return;

    // Check if already open
    const existing = openTabs.find((t) => t.path === filePath);
    if (existing) {
      setActiveTabPath(filePath);
      if (highlightRange) {
        setOpenTabs((prev) =>
          prev.map((t) => (t.path === filePath ? { ...t, highlightRange } : t))
        );
      }
      setCurrentView('ide');
      return;
    }

    try {
      const data = await ApiService.getFileContent(activeProject.id, filePath);
      const ext = filePath.split('.').pop()?.toLowerCase() || 'plaintext';
      const langMap: Record<string, string> = {
        ts: 'typescript',
        tsx: 'typescript',
        js: 'javascript',
        jsx: 'javascript',
        py: 'python',
        json: 'json',
        md: 'markdown',
        css: 'css',
        html: 'html',
        go: 'go',
        rs: 'rust',
      };

      const newTab: OpenFileTab = {
        path: filePath,
        name: filePath.split('/').pop() || filePath,
        content: data.content,
        language: langMap[ext] || 'plaintext',
        highlightRange,
      };

      setOpenTabs((prev) => [...prev, newTab]);
      setActiveTabPath(filePath);
      setCurrentView('ide');
    } catch (err) {
      console.error('Error opening file:', err);
    }
  };

  const handleCloseTab = (path: string) => {
    setOpenTabs((prev) => {
      const filtered = prev.filter((t) => t.path !== path);
      if (activeTabPath === path) {
        setActiveTabPath(filtered.length > 0 ? filtered[filtered.length - 1].path : null);
      }
      return filtered;
    });
  };

  const handleChangeContent = (path: string, content: string) => {
    setOpenTabs((prev) =>
      prev.map((t) => (t.path === path ? { ...t, content, isDirty: true } : t))
    );
  };

  const handleSaveFile = async (path: string) => {
    if (!activeProject) return;
    const tab = openTabs.find((t) => t.path === path);
    if (!tab) return;

    try {
      await ApiService.saveFileContent(activeProject.id, path, tab.content);
      setOpenTabs((prev) =>
        prev.map((t) => (t.path === path ? { ...t, isDirty: false } : t))
      );
    } catch (err) {
      console.error('Error saving file:', err);
    }
  };

  // 4. Citation click handler
  const handleSelectCitation = (citation: Citation) => {
    handleOpenFile(citation.file_path, {
      startLine: citation.start_line,
      endLine: citation.end_line,
    });
  };

  // 5. Chat Streaming Handler
  const handleSendMessage = async (query: string) => {
    if (!activeProject || isStreaming) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      projectId: activeProject.id,
      role: 'user',
      content: query,
    };

    const assistantMsgId = `ast-${Date.now()}`;
    const assistantMessage: ChatMessage = {
      id: assistantMsgId,
      projectId: activeProject.id,
      role: 'assistant',
      content: '',
      thought_steps: [],
      citations: [],
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setIsStreaming(true);

    let accumulatedContent = '';
    const accumulatedThoughts: string[] = [];
    let accumulatedCitations: Citation[] = [];

    const activeTab = openTabs.find((t) => t.path === activeTabPath);

    await ApiService.streamChat(
      activeProject.id,
      query,
      activeTab?.path,
      selectedEditorText || undefined,
      {
        onThought: (thought) => {
          accumulatedThoughts.push(thought);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, thought_steps: [...accumulatedThoughts] }
                : m
            )
          );
        },
        onChunk: (chunk) => {
          accumulatedContent += chunk;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, content: accumulatedContent }
                : m
            )
          );
        },
        onCitation: (citation) => {
          if (!accumulatedCitations.some((c) => c.file_path === citation.file_path && c.start_line === citation.start_line)) {
            accumulatedCitations.push(citation);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, citations: [...accumulatedCitations] }
                  : m
              )
            );
          }
        },
        onDone: (citations) => {
          accumulatedCitations = [...accumulatedCitations, ...citations];
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, citations: accumulatedCitations, isStreaming: false }
                : m
            )
          );
          setIsStreaming(false);
          ApiService.saveAssistantMessage(activeProject.id, accumulatedContent, accumulatedCitations, accumulatedThoughts);
        },
        onError: (err) => {
          console.error('Chat error:', err);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, content: `${m.content}\n\n[Error: ${err.message}]`, isStreaming: false }
                : m
            )
          );
          setIsStreaming(false);
        },
      }
    );
  };

  const activeTab = openTabs.find((t) => t.path === activeTabPath);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b0f19] text-slate-100 overflow-hidden font-sans select-none">
      {/* App Header */}
      <Header
        projects={projects}
        activeProject={activeProject}
        onSelectProject={(p) => setActiveProject(p)}
        onOpenNewProjectModal={() => setIsNewProjectModalOpen(true)}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        currentView={currentView}
        onChangeView={(v) => setCurrentView(v)}
        onReindex={() => activeProject && triggerIndex(activeProject.id)}
        isIndexing={isIndexing}
      />

      {/* Main Multi-Pane Workspace */}
      <div className="flex-1 flex overflow-hidden relative">
        {currentView === 'ide' ? (
          <>
            {/* Left: Adjustable File Explorer */}
            <div
              style={{ width: isLeftCollapsed ? '0px' : `${leftWidth}px` }}
              className={`h-full shrink-0 transition-[width] duration-150 ease-out overflow-hidden relative ${
                isLeftCollapsed ? 'w-0' : ''
              }`}
            >
              <FileExplorer
                tree={fileTree}
                activeFile={activeTabPath}
                onSelectFile={(p) => handleOpenFile(p)}
                symbols={symbols}
                onJumpToLine={(line) => {
                  if (activeTabPath) {
                    handleOpenFile(activeTabPath, { startLine: line, endLine: line + 5 });
                  }
                }}
              />
            </div>

            {/* Left Resizer Drag Handle */}
            <div
              onMouseDown={startDraggingLeft}
              onDoubleClick={() => setLeftWidth(260)}
              className="w-1.5 hover:w-2 bg-slate-900/60 hover:bg-blue-500/80 active:bg-blue-600 cursor-col-resize shrink-0 transition-all flex items-center justify-center group relative z-10 select-none"
              title="Drag to resize file explorer (Double-click to reset)"
            >
              <div className="w-0.5 h-8 rounded-full bg-slate-700 group-hover:bg-white transition-colors" />
              
              {/* Left Collapse Toggle Button */}
              <button
                onClick={() => setIsLeftCollapsed(!isLeftCollapsed)}
                className="absolute -right-3 top-2.5 w-5 h-5 rounded-full bg-slate-900 border border-slate-700 hover:border-blue-500 text-slate-400 hover:text-white flex items-center justify-center text-[10px] shadow-md z-20 transition-transform cursor-pointer"
                title={isLeftCollapsed ? 'Expand File Explorer' : 'Collapse File Explorer'}
              >
                {isLeftCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
              </button>
            </div>

            {/* Center: Monaco Code Editor */}
            <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
              <MonacoCodeEditor
                openTabs={openTabs}
                activeTabPath={activeTabPath}
                onSelectTab={(p) => setActiveTabPath(p)}
                onCloseTab={handleCloseTab}
                onChangeContent={handleChangeContent}
                onSaveFile={handleSaveFile}
                onSelectionChange={(text) => setSelectedEditorText(text)}
              />
            </div>

            {/* Right Resizer Drag Handle */}
            <div
              onMouseDown={startDraggingRight}
              onDoubleClick={() => setRightWidth(380)}
              className="w-1.5 hover:w-2 bg-slate-900/60 hover:bg-blue-500/80 active:bg-blue-600 cursor-col-resize shrink-0 transition-all flex items-center justify-center group relative z-10 select-none"
              title="Drag to resize AI Assistant (Double-click to reset)"
            >
              <div className="w-0.5 h-8 rounded-full bg-slate-700 group-hover:bg-white transition-colors" />

              {/* Right Collapse Toggle Button */}
              <button
                onClick={() => setIsRightCollapsed(!isRightCollapsed)}
                className="absolute -left-3 top-2.5 w-5 h-5 rounded-full bg-slate-900 border border-slate-700 hover:border-blue-500 text-slate-400 hover:text-white flex items-center justify-center text-[10px] shadow-md z-20 transition-transform cursor-pointer"
                title={isRightCollapsed ? 'Expand AI Assistant' : 'Collapse AI Assistant'}
              >
                {isRightCollapsed ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
            </div>

            {/* Right: Adjustable AI Assistant Chat */}
            <div
              style={{ width: isRightCollapsed ? '0px' : `${rightWidth}px` }}
              className={`h-full shrink-0 transition-[width] duration-150 ease-out overflow-hidden relative ${
                isRightCollapsed ? 'w-0' : ''
              }`}
            >
              <ChatPanel
                messages={messages}
                onSendMessage={handleSendMessage}
                onClearHistory={() => setMessages([])}
                onSelectCitation={handleSelectCitation}
                isStreaming={isStreaming}
                activeFile={activeTabPath}
                selectedCode={selectedEditorText}
              />
            </div>
          </>
        ) : currentView === 'graph' ? (
          <ArchitectureVisualizer
            projectId={activeProject?.id || ''}
            onOpenFile={(p) => handleOpenFile(p)}
          />
        ) : (
          <AIToolsSuite
            projectId={activeProject?.id || ''}
            activeFile={activeTabPath}
            activeFileContent={activeTab?.content}
            onOpenFile={(p) => handleOpenFile(p)}
          />
        )}
      </div>

      {/* Modals */}
      <NewProjectModal
        isOpen={isNewProjectModalOpen}
        onClose={() => setIsNewProjectModalOpen(false)}
        onProjectCreated={(p) => {
          setProjects((prev) => [p, ...prev]);
          setActiveProject(p);
        }}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
      />
    </div>
  );
}

export default App;
