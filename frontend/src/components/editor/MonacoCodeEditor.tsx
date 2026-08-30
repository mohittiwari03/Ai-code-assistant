import React, { useRef, useEffect, useState } from 'react';
import type { OnMount } from '@monaco-editor/react';
import Editor from '@monaco-editor/react';
import type { OpenFileTab } from '../../types';
import {
  X,
  Save,
  Copy,
  Check,
  Lock,
  Unlock,
  FileCode
} from 'lucide-react';

interface MonacoCodeEditorProps {
  openTabs: OpenFileTab[];
  activeTabPath: string | null;
  onSelectTab: (path: string) => void;
  onCloseTab: (path: string) => void;
  onChangeContent: (path: string, content: string) => void;
  onSaveFile: (path: string) => void;
  onSelectionChange?: (selectedText: string) => void;
}

export const MonacoCodeEditor: React.FC<MonacoCodeEditorProps> = ({
  openTabs,
  activeTabPath,
  onSelectTab,
  onCloseTab,
  onChangeContent,
  onSaveFile,
  onSelectionChange
}) => {
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);

  const activeTab = openTabs.find((t) => t.path === activeTabPath);

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Track text selection for AI context
    editor.onDidChangeCursorSelection((e) => {
      const selection = editor.getModel()?.getValueInRange(e.selection);
      if (onSelectionChange) {
        onSelectionChange(selection || '');
      }
    });

    // Keyboard shortcut Ctrl+S
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (activeTabPath) {
        onSaveFile(activeTabPath);
      }
    });
  };

  // Jump and highlight lines if activeTab has highlightRange
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current || !activeTab?.highlightRange) return;

    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const { startLine, endLine } = activeTab.highlightRange;

    editor.revealLinesInCenter(startLine, endLine);
    editor.setPosition({ lineNumber: startLine, column: 1 });

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
      {
        range: new monaco.Range(startLine, 1, endLine, 1),
        options: {
          isWholeLine: true,
          className: 'monaco-citation-highlight',
          linesDecorationsClassName: 'bg-blue-500 w-1',
        },
      },
    ]);
  }, [activeTab?.highlightRange, activeTabPath]);

  const copyCode = () => {
    if (!activeTab?.content) return;
    navigator.clipboard.writeText(activeTab.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (openTabs.length === 0 || !activeTab) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 text-slate-500 select-none p-8">
        <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-4 text-slate-600">
          <FileCode className="w-7 h-7" />
        </div>
        <h3 className="text-base font-semibold text-slate-300 mb-1">No File Open</h3>
        <p className="text-xs text-slate-500 max-w-sm text-center">
          Select a file from the explorer on the left, or ask the AI Assistant a question to jump directly to source citations.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
      {/* Tab Bar */}
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-sm select-none">
        <div className="flex items-center overflow-x-auto no-scrollbar">
          {openTabs.map((tab) => {
            const isActive = tab.path === activeTabPath;
            return (
              <div
                key={tab.path}
                onClick={() => onSelectTab(tab.path)}
                className={`group flex items-center gap-2 px-3.5 py-2 text-xs font-mono border-r border-slate-800/80 cursor-pointer transition-colors border-t-2 ${
                  isActive
                    ? 'bg-slate-900 text-blue-400 border-t-blue-500 font-medium'
                    : 'bg-slate-950/40 text-slate-400 border-t-transparent hover:bg-slate-900/60 hover:text-slate-200'
                }`}
              >
                <span>{tab.name}</span>
                {tab.isDirty && <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.path);
                  }}
                  className="p-0.5 rounded text-slate-500 hover:text-slate-200 hover:bg-slate-800/80 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1.5 px-3 py-1">
          <button
            onClick={() => setIsReadOnly(!isReadOnly)}
            className="flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-slate-200 px-2 py-1 rounded bg-slate-900 border border-slate-800 transition-colors cursor-pointer"
            title={isReadOnly ? 'Switch to Edit mode' : 'Switch to Read-only'}
          >
            {isReadOnly ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3 text-emerald-400" />}
            <span>{isReadOnly ? 'Read-only' : 'Editable'}</span>
          </button>

          <button
            onClick={() => onSaveFile(activeTab.path)}
            disabled={!activeTab.isDirty}
            className={`flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded border transition-colors cursor-pointer ${
              activeTab.isDirty
                ? 'bg-blue-600 border-blue-500 text-white hover:bg-blue-500 shadow-sm shadow-blue-500/20'
                : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
            title="Save file (Ctrl+S)"
          >
            <Save className="w-3 h-3" />
            <span>Save</span>
          </button>

          <button
            onClick={copyCode}
            className="p-1 text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 rounded transition-colors cursor-pointer"
            title="Copy code to clipboard"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 relative">
        <Editor
          height="100%"
          language={activeTab.language}
          value={activeTab.content}
          theme="vs-dark"
          options={{
            readOnly: isReadOnly,
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace",
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            lineNumbers: 'on',
            renderLineHighlight: 'all',
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
          }}
          onChange={(val) => {
            if (val !== undefined) {
              onChangeContent(activeTab.path, val);
            }
          }}
          onMount={handleEditorDidMount}
        />
      </div>

      {/* Status Bar */}
      <div className="h-6 bg-slate-950 border-t border-slate-800/80 px-3 flex items-center justify-between text-[11px] text-slate-500 font-mono select-none">
        <div className="flex items-center gap-3">
          <span className="text-blue-400 font-medium">{activeTab.language.toUpperCase()}</span>
          <span>{activeTab.path}</span>
        </div>
        <div className="flex items-center gap-3">
          <span>UTF-8</span>
          <span>Lines: {activeTab.content.split('\n').length}</span>
        </div>
      </div>
    </div>
  );
};
