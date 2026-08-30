import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage, Citation } from '../../types';
import {
  Send,
  Sparkles,
  Bot,
  User,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Zap,
  ShieldAlert,
  FileCheck,
  Compass,
  FileCode2
} from 'lucide-react';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (query: string) => void;
  onClearHistory: () => void;
  onSelectCitation: (citation: Citation) => void;
  isStreaming: boolean;
  activeFile: string | null;
  selectedCode: string | null;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  onSendMessage,
  onClearHistory,
  onSelectCitation,
  isStreaming,
  activeFile,
  selectedCode,
}) => {
  const [inputQuery, setInputQuery] = useState('');
  const [showThoughts, setShowThoughts] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || isStreaming) return;
    onSendMessage(inputQuery.trim());
    setInputQuery('');
  };

  const handleQuickPrompt = (prompt: string) => {
    if (isStreaming) return;
    onSendMessage(prompt);
  };

  const toggleThoughts = (id: string) => {
    setShowThoughts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="h-full flex flex-col bg-slate-950/70 border-l border-slate-800/80 w-full select-none">
      {/* Chat Header */}
      <div className="h-12 border-b border-slate-800/80 px-4 flex items-center justify-between bg-slate-900/40">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Bot className="w-3.5 h-3.5" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-200">AI Assistant</h2>
            <p className="text-[10px] text-slate-500">Gemini RAG + AST Agent</p>
          </div>
        </div>

        <button
          onClick={onClearHistory}
          className="p-1 text-slate-500 hover:text-slate-300 hover:bg-slate-800/80 rounded transition-colors cursor-pointer"
          title="Clear chat history"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-3 shadow-lg shadow-blue-500/10">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <h3 className="text-sm font-semibold text-slate-200 mb-1">Codebase Intelligence</h3>
            <p className="text-[11px] text-slate-400 max-w-xs mb-4">
              Ask any question about architecture, functions, bugs, or generate tests with accurate line-number citations.
            </p>

            {/* Quick Action Chips */}
            <div className="w-full space-y-1.5">
              <button
                onClick={() => handleQuickPrompt('Explain the architecture and high-level structure of this codebase.')}
                className="w-full text-left p-2 rounded-lg bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 text-slate-300 flex items-center gap-2 transition-colors cursor-pointer group"
              >
                <Compass className="w-3.5 h-3.5 text-indigo-400 shrink-0 group-hover:scale-110 transition-transform" />
                <span className="truncate">Explain codebase architecture</span>
              </button>

              <button
                onClick={() => handleQuickPrompt(`Explain the purpose and key functions in ${activeFile || 'the active file'}.`)}
                className="w-full text-left p-2 rounded-lg bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 text-slate-300 flex items-center gap-2 transition-colors cursor-pointer group"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-400 shrink-0 group-hover:scale-110 transition-transform" />
                <span className="truncate">Explain {activeFile ? activeFile.split('/').pop() : 'active file'}</span>
              </button>

              <button
                onClick={() => handleQuickPrompt(`Scan ${activeFile || 'the codebase'} for potential security vulnerabilities and edge-case bugs.`)}
                className="w-full text-left p-2 rounded-lg bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 text-slate-300 flex items-center gap-2 transition-colors cursor-pointer group"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
                <span className="truncate">Scan for bugs & vulnerabilities</span>
              </button>

              <button
                onClick={() => handleQuickPrompt(`Generate robust unit tests covering edge cases for ${activeFile || 'this module'}.`)}
                className="w-full text-left p-2 rounded-lg bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 text-slate-300 flex items-center gap-2 transition-colors cursor-pointer group"
              >
                <FileCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
                <span className="truncate">Generate unit tests</span>
              </button>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-1.5 ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
                {msg.role === 'user' ? (
                  <>
                    <span>You</span>
                    <User className="w-3 h-3 text-slate-400" />
                  </>
                ) : (
                  <>
                    <Bot className="w-3 h-3 text-blue-400" />
                    <span>Antigravity Agent</span>
                  </>
                )}
              </div>

              {/* Thought Steps Accordion */}
              {msg.thought_steps && msg.thought_steps.length > 0 && (
                <div className="w-full max-w-[95%] mb-1">
                  <button
                    onClick={() => toggleThoughts(msg.id)}
                    className="flex items-center justify-between w-full px-2.5 py-1 rounded bg-slate-900/90 border border-slate-800 text-[10px] text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-3 h-3 text-amber-400 animate-pulse" />
                      <span>Agent Reasoning Trace ({msg.thought_steps.length} steps)</span>
                    </div>
                    {showThoughts[msg.id] ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>

                  {showThoughts[msg.id] && (
                    <div className="mt-1 p-2 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400 font-mono space-y-1">
                      {msg.thought_steps.map((t, idx) => (
                        <div key={idx} className="flex items-start gap-1.5">
                          <span className="text-blue-500">›</span>
                          <span>{t}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Message Content Bubble */}
              <div
                className={`p-3 rounded-xl max-w-[95%] leading-relaxed select-text ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white font-medium shadow-md shadow-blue-600/20'
                    : 'bg-slate-900/90 border border-slate-800 text-slate-200 shadow-md'
                }`}
              >
                <div className="whitespace-pre-wrap font-sans text-xs">{msg.content}</div>

                {/* Citations Badges */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5">
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">
                      Referenced Code Citations:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.citations.map((c, idx) => (
                        <button
                          key={idx}
                          onClick={() => onSelectCitation(c)}
                          className="flex items-center gap-1 bg-blue-950/60 hover:bg-blue-900/60 border border-blue-800/50 text-blue-300 hover:text-blue-200 text-[11px] font-mono px-2 py-1 rounded-md transition-colors cursor-pointer group"
                          title={`Click to open ${c.file_path} (Lines ${c.start_line}-${c.end_line}) in editor`}
                        >
                          <FileCode2 className="w-3 h-3 text-blue-400 group-hover:scale-110 transition-transform" />
                          <span>
                            {c.file_path.split('/').pop()}#L{c.start_line}-{c.end_line}
                          </span>
                          <ExternalLink className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Context Attachment Info Bar */}
      {(activeFile || selectedCode) && (
        <div className="px-4 py-1.5 bg-slate-900/60 border-t border-slate-800/60 text-[10px] text-slate-400 flex items-center justify-between font-mono truncate">
          <div className="flex items-center gap-1.5 truncate">
            <FileCode2 className="w-3 h-3 text-blue-400 shrink-0" />
            <span className="truncate">Context: {activeFile || 'No file'}</span>
          </div>
          {selectedCode && (
            <span className="text-amber-400 bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-800/40 shrink-0">
              {selectedCode.split('\n').length} lines selected
            </span>
          )}
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-slate-800/80 bg-slate-900/40">
        <div className="relative">
          <textarea
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder={
              activeFile
                ? `Ask anything about ${activeFile.split('/').pop()} or codebase...`
                : 'Ask anything about this codebase...'
            }
            rows={2}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-3 pr-10 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors resize-none"
          />
          <button
            type="submit"
            disabled={!inputQuery.trim() || isStreaming}
            className={`absolute right-2.5 bottom-3.5 p-1.5 rounded-lg transition-all cursor-pointer ${
              inputQuery.trim() && !isStreaming
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30 hover:bg-blue-500'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};
