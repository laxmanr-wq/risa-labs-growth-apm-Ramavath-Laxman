import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, CheckCircle2, AlertTriangle, Sparkles, KeyRound, X, Play, ShieldAlert } from 'lucide-react';
import { ChatMessage, ProposedAction } from '../types';

interface CopilotProps {
  asOfDate: string;
  attribution: string;
  onDataMutated: () => void;
  isOpen: boolean;
  onClose?: () => void;
}

const SAMPLE_PROMPTS = [
  'Where are the biggest bottlenecks in our attendee funnel?',
  'Compare Paid Social vs College Partnerships vs Student Referrals',
  'What if we reallocate ₹45,000 from Paid Social to College Partnerships?',
  'Recommend priority actions and create a task to close the visitor gap',
  'Which sponsor channels actually converted and how do activations link?',
  'What is the bank cash receipt status and attendee college breakdown?',
];

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  const formatInline = (str: string) => {
    const parts = str.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((p, idx) => {
      if (p.startsWith('**') && p.endsWith('**')) {
        return <strong key={idx} className="font-semibold text-white">{p.slice(2, -2)}</strong>;
      }
      if (p.startsWith('`') && p.endsWith('`')) {
        return <code key={idx} className="rounded bg-slate-800 px-1 py-0.5 text-[11px] font-mono text-sky-300">{p.slice(1, -1)}</code>;
      }
      return p;
    });
  };

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
      const headers = line.split('|').slice(1, -1).map((s) => s.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(lines[i].split('|').slice(1, -1).map((s) => s.trim()));
        i++;
      }
      elements.push(
        <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-lg border border-slate-700/80">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-slate-800/90 text-slate-300">
              <tr>
                {headers.map((h, idx) => (
                  <th key={idx} className="px-2 py-1.5 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900/60">
              {rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {r.map((cell, cIdx) => (
                    <td key={cIdx} className="px-2 py-1.5 text-slate-200 whitespace-nowrap">{formatInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(<h4 key={i} className="mt-2 mb-1 text-xs font-bold text-indigo-300">{formatInline(line.slice(4))}</h4>);
    } else if (line.trim().startsWith('- ')) {
      elements.push(
        <div key={i} className="flex gap-1.5 text-xs leading-relaxed text-slate-200 ml-1">
          <span className="text-indigo-400">•</span>
          <span>{formatInline(line.trim().slice(2))}</span>
        </div>
      );
    } else if (/^\d+\.\s/.test(line.trim())) {
      elements.push(<p key={i} className="text-xs leading-relaxed text-slate-200 ml-1">{formatInline(line.trim())}</p>);
    } else if (line.trim() === '') {
      elements.push(<div key={i} className="h-1.5" />);
    } else {
      elements.push(<p key={i} className="text-xs leading-relaxed text-slate-200">{formatInline(line)}</p>);
    }
    i++;
  }
  return <div className="space-y-1">{elements}</div>;
}

export const CopilotDrawer: React.FC<CopilotProps> = ({
  asOfDate,
  attribution,
  onDataMutated,
  isOpen,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      mode: 'local-grounded',
      content:
        `Hi! I'm your **CampusFest 2025 AI Growth Analyst**.\n\n` +
        `I'm connected directly to the live persisted Attendee & Sponsor datasets (currently viewing snapshot **${asOfDate}**, attribution **\`${attribution}\`**). Ask me to diagnose bottlenecks, run budget simulations, propose executable actions, or test me on data gaps.`,
      evidence: ['Live Attendee + Sponsor persisted store'],
      confidence: 'high',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoRunning, setDemoRunning] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('campusfest_gemini_key') || '');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const sendMessage = async (text: string, overrideHistory?: Array<{ role: string; content: string }>) => {
    const q = text.trim();
    if (!q || loading) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}-${Math.random()}`, role: 'user', content: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const hist = overrideHistory ?? messages.slice(-6).map((m) => ({ role: m.role, content: m.content }));
      const resp = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: q,
          history: hist,
          asOfDate,
          attribution,
          apiKey: apiKey || undefined,
        }),
      });
      const data = await resp.json();
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}-${Math.random()}`,
        role: 'assistant',
        content: data.answer || data.error || 'Unable to compute response.',
        mode: data.mode,
        evidence: data.evidence || [],
        assumptions: data.assumptions || [],
        confidence: data.confidence,
        proposedActions: data.proposedActions || [],
        executedIds: [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
      return assistantMsg;
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: 'assistant', content: 'Network error reaching Growth Center API.' },
      ]);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const runGuidedDemo = async () => {
    if (demoRunning || loading) return;
    setDemoRunning(true);
    const steps = [
      'Where are the biggest bottlenecks in our attendee funnel?',
      'Tell me about Paid Social',
      'What is its opt-out rate and CPA?',
      'What is the bank cash receipt status and attendee college breakdown?',
      'What if we reallocate ₹45,000 from Paid Social to College Partnerships?',
    ];
    let rollingHist: Array<{ role: string; content: string }> = [];
    for (const q of steps) {
      const reply = await sendMessage(q, rollingHist);
      rollingHist = [
        ...rollingHist,
        { role: 'user', content: q },
        { role: 'assistant', content: reply?.content || '' },
      ].slice(-6);
    }
    setDemoRunning(false);
  };

  const executeAction = async (msgId: string, action: ProposedAction) => {
    try {
      const resp = await fetch('/api/copilot/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await resp.json();
      if (data.ok) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId ? { ...m, executedIds: [...(m.executedIds || []), action.id] } : m
          )
        );
        onDataMutated();
      }
    } catch {
      // ignore
    }
  };

  return (
    <aside className="flex h-full flex-col border-l border-slate-800 bg-slate-950/95">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">AI Growth Analyst</h2>
            <p className="text-[11px] text-slate-400">
              {apiKey ? 'Gemini Grounded Mode' : 'Live Deterministic Analyst'} · {asOfDate}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={runGuidedDemo}
            disabled={demoRunning || loading}
            title="Run complete 5-step workflow: diagnosis, follow-up, missing-data boundary & actionable proposal"
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/25 disabled:opacity-40 cursor-pointer"
          >
            <Play className="h-3 w-3" /> {demoRunning ? 'Running…' : 'Demo Flow'}
          </button>
          <button
            onClick={() => setShowKeyModal((v) => !v)}
            title="Configure optional Gemini API Key"
            className={`rounded-lg p-1.5 text-xs border transition ${
              apiKey ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
          </button>
          {onClose && (
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {showKeyModal && (
        <div className="border-b border-slate-800 bg-slate-900/90 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-200">
            <span>Optional Gemini API Key (Stored locally in browser)</span>
            <button onClick={() => setShowKeyModal(false)} className="text-slate-400 hover:text-white"><X className="h-3.5 w-3.5" /></button>
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                localStorage.setItem('campusfest_gemini_key', e.target.value);
              }}
              placeholder="AIza... (leave blank for built-in analyst)"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
            {apiKey && (
              <button
                onClick={() => {
                  setApiKey('');
                  localStorage.removeItem('campusfest_gemini_key');
                }}
                className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[95%] rounded-xl px-3.5 py-2.5 ${
                m.role === 'user'
                  ? 'bg-indigo-600 text-white text-xs'
                  : 'border border-slate-800 bg-slate-900/90 text-slate-100'
              }`}
            >
              {m.role === 'user' ? m.content : renderMarkdown(m.content)}

              {m.confidence === 'insufficient_data' && (
                <div className="mt-2 flex items-center gap-1.5 rounded-md bg-amber-500/10 border border-amber-500/30 px-2 py-1 text-[11px] text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  <span>Boundary check: Refused to extrapolate unsupported fields</span>
                </div>
              )}

              {m.evidence && m.evidence.length > 0 && (
                <div className="mt-2.5 border-t border-slate-800 pt-2 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Evidence & Grounding</div>
                  {m.evidence.map((e, i) => (
                    <div key={i} className="text-[11px] text-emerald-300/90 flex items-start gap-1">
                      <span>✓</span>
                      <span>{e}</span>
                    </div>
                  ))}
                </div>
              )}

              {m.assumptions && m.assumptions.length > 0 && (
                <div className="mt-1.5 space-y-0.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Assumptions</div>
                  {m.assumptions.map((a, i) => (
                    <div key={i} className="text-[11px] text-amber-300/90 flex items-start gap-1">
                      <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                      <span>{a}</span>
                    </div>
                  ))}
                </div>
              )}

              {m.proposedActions && m.proposedActions.length > 0 && (
                <div className="mt-3 space-y-2 border-t border-slate-800 pt-2.5">
                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                    <Sparkles className="h-3 w-3" /> Proposed Actions (Requires Confirmation)
                  </div>
                  {m.proposedActions.map((act) => {
                    const done = m.executedIds?.includes(act.id);
                    return (
                      <div key={act.id} className="rounded-lg border border-indigo-500/30 bg-indigo-950/30 p-2.5 space-y-1.5">
                        <div className="text-xs font-semibold text-white">{act.title}</div>
                        <div className="text-[11px] text-slate-300">{act.description}</div>
                        <button
                          disabled={done}
                          onClick={() => executeAction(m.id, act)}
                          className={`mt-1 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                            done
                              ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                              : 'bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer'
                          }`}
                        >
                          {done ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Executed & Saved
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3" /> Confirm & Execute
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Bot className="h-3.5 w-3.5 animate-pulse text-indigo-400" />
            <span>Querying live dataset & verifying calculations...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-slate-800 p-3 space-y-2.5 bg-slate-950">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {SAMPLE_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              className="shrink-0 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-indigo-500/50 hover:text-white transition cursor-pointer"
            >
              {p.length > 44 ? p.slice(0, 44) + '…' : p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about metrics, simulations, actions, or data limits..."
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-white hover:bg-indigo-500 disabled:opacity-40 transition cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
};
