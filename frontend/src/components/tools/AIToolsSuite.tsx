import React, { useState } from 'react';
import { ApiService } from '../../services/api';
import {
  ShieldAlert,
  FileCheck,
  Zap,
  Play,
  Copy,
  Check,
  RefreshCw,
  FileCode,
  Sparkles
} from 'lucide-react';

interface AIToolsSuiteProps {
  projectId: string;
  activeFile: string | null;
  activeFileContent?: string;
  onOpenFile: (filePath: string) => void;
}

export const AIToolsSuite: React.FC<AIToolsSuiteProps> = ({
  projectId,
  activeFile,
  activeFileContent,
}) => {
  const [activeTab, setActiveTab] = useState<'bugs' | 'tests' | 'refactor'>('bugs');
  const [testFramework, setTestFramework] = useState('Jest/Vitest');
  const [refactorGoal, setRefactorGoal] = useState('Improve readability, reduce cyclomatic complexity, and add type safety');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleRunTool = async () => {
    setIsLoading(true);
    setResult(null);

    try {
      if (activeTab === 'bugs') {
        const data = await ApiService.runBugScan(projectId, activeFile || undefined, activeFileContent || undefined);
        setResult(data.analysis);
      } else if (activeTab === 'tests') {
        const data = await ApiService.generateTests(projectId, activeFile || 'active_module', activeFileContent || undefined, testFramework);
        setResult(data.tests);
      } else if (activeTab === 'refactor') {
        const data = await ApiService.refactorCode(projectId, activeFile || 'active_module', activeFileContent || '// active code', refactorGoal);
        setResult(data.refactored);
      }
    } catch (err: any) {
      setResult(`Error executing AI tool: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const copyResult = () => {
    if (!result) return;
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden select-none">
      {/* Tool Header Switcher */}
      <div className="h-14 border-b border-slate-800/80 bg-slate-900/40 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setActiveTab('bugs');
              setResult(null);
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'bugs'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Bug & Security Scanner</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('tests');
              setResult(null);
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'tests'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCheck className="w-4 h-4 text-emerald-400" />
            <span>Unit Test Generator</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('refactor');
              setResult(null);
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'refactor'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-4 h-4 text-blue-400" />
            <span>Code Refactor & Optimizer</span>
          </button>
        </div>

        {/* Action Button */}
        <button
          onClick={handleRunTool}
          disabled={isLoading}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-bold text-white transition-all cursor-pointer shadow-lg ${
            isLoading
              ? 'bg-blue-800 opacity-60 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500 shadow-blue-500/20'
          }`}
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing AST...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run {activeTab === 'bugs' ? 'Scanner' : activeTab === 'tests' ? 'Test Gen' : 'Refactor'}</span>
            </>
          )}
        </button>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden p-6 gap-6">
        {/* Left Config Panel */}
        <div className="w-80 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Target Context
              </h3>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200">
                <FileCode className="w-4 h-4 text-blue-400 shrink-0" />
                <span className="truncate">{activeFile || 'No file selected (Using codebase)'}</span>
              </div>
            </div>

            {activeTab === 'tests' && (
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                  Test Framework
                </label>
                <select
                  value={testFramework}
                  onChange={(e) => setTestFramework(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="Jest/Vitest">Jest / Vitest (TS/JS)</option>
                  <option value="PyTest">PyTest (Python)</option>
                  <option value="Go test">Go testing package</option>
                  <option value="JUnit">JUnit (Java)</option>
                  <option value="Rust cargo test">Rust Built-in Tests</option>
                </select>
              </div>
            )}

            {activeTab === 'refactor' && (
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                  Refactoring Objective
                </label>
                <textarea
                  rows={3}
                  value={refactorGoal}
                  onChange={(e) => setRefactorGoal(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 resize-none"
                  placeholder="E.g. Convert to functional style, optimize loops..."
                />
              </div>
            )}

            <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-800/30 text-xs text-blue-300 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>
                Antigravity AI analyzes class hierarchies, method scopes, and dependencies before generating recommendations.
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500">
            Powered by Gemini Code Analysis & Tree-sitter AST
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="flex-1 bg-slate-900/60 border border-slate-800/80 rounded-2xl flex flex-col overflow-hidden">
          <div className="h-11 border-b border-slate-800/80 px-4 flex items-center justify-between bg-slate-950/40">
            <span className="text-xs font-bold text-slate-300">Analysis & Generated Output</span>
            {result && (
              <button
                onClick={copyResult}
                className="flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-slate-200 px-2.5 py-1 rounded bg-slate-900 border border-slate-800 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Output</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex-1 p-5 overflow-y-auto font-mono text-xs text-slate-200 whitespace-pre-wrap select-text">
            {isLoading ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mb-3" />
                <p>Generating intelligent code output...</p>
              </div>
            ) : result ? (
              result
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500">
                <p>Click "Run {activeTab === 'bugs' ? 'Scanner' : activeTab === 'tests' ? 'Test Gen' : 'Refactor'}" to start analysis.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
