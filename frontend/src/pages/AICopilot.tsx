import { useState, useEffect, useRef } from 'react'
import { useStore } from '../store'
import { copilotAsk } from '../services/api'
import { Bot, Send, Clock, Zap, AlertTriangle, Database } from 'lucide-react'
import { Button } from '../components/Button'

const SUGGESTIONS = [
  'Which machine has the highest failure risk?',
  'Why is machine M-102 overheating?',
  'Which machine requires immediate maintenance?',
  'What is the average Remaining Useful Life?',
  'Which machines are operating abnormally?',
  'How much maintenance cost can be saved?',
  'What maintenance action should I perform?',
  'Show the most critical machine.',
]

export default function AICopilot() {
  const {
    copilotMessages,
    addCopilotMessage,
    setCopilotMessages,
    selectedMachine,
  } = useStore()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  const send = async (preset?: string) => {
    const text = (preset ?? input).trim()
    if (!text) return
    const userMsg: any = {
      id: Date.now(),
      role: 'user' as const,
      content: text,
      timestamp: new Date().toISOString(),
    }
    addCopilotMessage(userMsg)
    setInput('')
    setLoading(true)

    try {
      const reply = await copilotAsk(text, selectedMachine || undefined)
      const botMsg: any = {
        id: Date.now() + 1,
        role: 'assistant' as const,
        content: reply,
        timestamp: new Date().toISOString(),
        dataSource: 'intellimaint_platform',
      }
      addCopilotMessage(botMsg)
    } catch (e) {
      addCopilotMessage({
        id: Date.now() + 1,
        role: 'assistant',
        content: 'Sorry, I could not reach the IntelliMaint backend. Please ensure the server is running.',
        timestamp: new Date().toISOString(),
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [copilotMessages])

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Maintenance Copilot</h1>
          <p className="page-subtitle">Ask about machine health, risk, RUL, and maintenance — powered by live platform data</p>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title mb-3">Suggested Questions</h3>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((q) => (
            <Button
              key={q}
              variant="ghost"
              size="sm"
              onClick={() => send(q)}
              className="text-xs"
            >
              {q}
            </Button>
          ))}
        </div>
      </div>

      <div className="card flex flex-col h-[600px] min-h-0">
        <div className="flex-1 overflow-y-auto pr-2 space-y-4" ref={endRef}>
          {copilotMessages.length === 0 && (
            <div className="empty-state h-full">
              <Bot size={48} className="empty-state-icon" />
              <p className="empty-state-title">IntelliMaint Copilot</p>
              <p className="empty-state-desc">Ask anything about machine health, failures, RUL, and maintenance.</p>
            </div>
          )}
          {copilotMessages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  m.role === 'user' ? 'bg-cyan-600 text-white' : 'bg-[var(--bg-tertiary)] text-slate-300 border border-[var(--border-primary)]'
                }`}
              >
                {m.role === 'user' ? 'U' : 'IM'}
              </div>
              <div className={`p-3 rounded-xl ${m.role === 'user' ? 'bg-cyan-600/20 text-white border border-cyan-500/40' : 'bg-[var(--bg-tertiary)]/50 text-slate-100 border border-[var(--border-primary)]'}`}>
                <div className="text-sm text-slate-400 mb-1">{m.role === 'user' ? 'You' : 'IntelliMaint Copilot'}</div>
                <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">{m.content}</div>
                <div className="text-[10px] text-slate-500 mt-2">{new Date(m.timestamp).toLocaleTimeString()}</div>
                {m.dataSource && m.role === 'assistant' && (
                  <div className="text-[10px] text-cyan-500 mt-1 flex items-center gap-1">
                    <Database size={10} />
                    Live platform data
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="mr-11 flex items-center gap-2 text-slate-500 text-sm">
              <div className="w-3 h-3 rounded-full border-2 border-cyan-500/30 border-t-cyan-500 animate-spin" />
              Typing…
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="p-3 border-t border-[var(--border-primary)] bg-[var(--bg-secondary)]/50 shrink-0">
          <form onSubmit={(e) => { e.preventDefault(); send() }} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about machine health, failures, RUL, maintenance…"
              disabled={loading}
              className="flex-1-safe bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg pl-3 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={<Send size={16} />}
              disabled={loading || !input.trim()}
            >
              Send
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}