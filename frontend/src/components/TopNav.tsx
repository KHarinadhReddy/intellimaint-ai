import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import {
  Bell, Menu, HelpCircle, LogOut, Settings, FileText, CheckCircle2, Clock,
  X, ExternalLink, ShieldAlert, BookOpen, ChevronDown, CircleDot,
} from 'lucide-react'

type MenuKey = 'notifications' | 'help' | 'profile' | null

const severityStyles: Record<string, string> = {
  critical: 'border-red-500/40 bg-red-500/10 text-red-400',
  high: 'border-orange-500/40 bg-orange-500/10 text-orange-400',
  medium: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
  low: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
}

const guideLinks = [
  { to: '/live-monitoring', label: 'Live monitoring', desc: 'Stream real-time sensor telemetry' },
  { to: '/digital-twin', label: 'Digital twin', desc: 'Inspect component health and run what-if scenarios' },
  { to: '/ai-predictions', label: 'AI predictions', desc: 'Review failure risk and model transparency' },
  { to: '/maintenance-planner', label: 'Maintenance planner', desc: 'Create, assign, and track work orders' },
]

export default function TopNav() {
  const {
    sidebarOpen,
    setSidebarOpen,
    alerts,
    connected,
    acknowledgeAlert,
    resolveAlert,
    setSelectedMachine,
    userName,
    userEmail,
    logoutDemo,
  } = useStore()
  const [menu, setMenu] = useState<MenuKey>(null)
  const navigate = useNavigate()
  const rootRef = useRef<HTMLDivElement>(null)

  const unresolved = alerts.filter((a) => !a.resolved)
  const criticalCount = unresolved.filter((a) => a.severity === 'critical').length

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setMenu(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const go = (path: string) => {
    setMenu(null)
    navigate(path)
  }

  const handleSignOut = () => {
    setMenu(null)
    setSelectedMachine(null)
    logoutDemo()
    navigate('/')
  }

  const markAllRead = async () => {
    await Promise.all(unresolved.slice(0, 20).map((a) => resolveAlert(a.id)))
  }

  return (
    <header
      ref={rootRef}
      className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 px-4 md:px-6 bg-[#0a0f1c]/95 backdrop-blur border-b border-white/10"
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 -ml-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition lg:hidden"
          aria-label="Toggle sidebar"
          aria-expanded={sidebarOpen}
        >
          <Menu size={22} />
        </button>
        <button
          onClick={() => go('/machine-management')}
          className="hidden md:flex items-center gap-2 min-w-0 rounded-lg px-2 py-2 hover:bg-white/5 transition"
          title="View plant assets"
        >
          <div className="w-1 h-7 bg-cyan-500 rounded-full shrink-0" />
          <span className="text-slate-300 text-sm font-medium truncate">Plant A · Production Line 1-3</span>
          <ChevronDown size={14} className="text-slate-500 shrink-0" />
        </button>
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        <button
          onClick={() => go('/live-monitoring')}
          className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border transition ${
            connected
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/15'
              : 'bg-slate-500/10 border-slate-500/30 text-slate-400 hover:bg-slate-500/15'
          }`}
          title={connected ? 'Live WebSocket stream connected' : 'WebSocket disconnected'}
        >
          <CircleDot size={14} className={connected ? 'animate-pulse' : ''} />
          <span className="text-xs font-semibold">{connected ? 'Live' : 'Offline'}</span>
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setMenu(menu === 'notifications' ? null : 'notifications')}
            className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"
            aria-label={`Notifications (${unresolved.length} unresolved)`}
            aria-expanded={menu === 'notifications'}
          >
            <Bell size={20} />
            {unresolved.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unresolved.length > 99 ? '99+' : unresolved.length}
              </span>
            )}
          </button>

          {menu === 'notifications' && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-white/10 bg-[#0f172a] shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-semibold text-white">Alert Center</h3>
                  <p className="text-xs text-slate-500">
                    {unresolved.length} unresolved{criticalCount > 0 ? ` · ${criticalCount} critical` : ''}
                  </p>
                </div>
                <button
                  onClick={() => setMenu(null)}
                  className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5"
                  aria-label="Close notifications"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto">
                {unresolved.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-500">
                    <CheckCircle2 size={28} className="mx-auto mb-2 text-emerald-500/60" />
                    All systems nominal
                  </div>
                ) : (
                  unresolved.slice(0, 8).map((a) => (
                    <div key={a.id} className="flex items-start gap-2.5 px-4 py-3 border-b border-white/5 last:border-0">
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        a.severity === 'critical' ? 'bg-red-500' :
                        a.severity === 'high' ? 'bg-orange-500' :
                        a.severity === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{a.machine_id}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full border capitalize ${severityStyles[a.severity] || severityStyles.medium}`}>
                            {a.severity}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{a.message}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          onClick={() => acknowledgeAlert(a.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-white/5"
                          title="Acknowledge"
                          aria-label={`Acknowledge alert for ${a.machine_id}`}
                        >
                          <Clock size={14} />
                        </button>
                        <button
                          onClick={() => resolveAlert(a.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-emerald-400 hover:bg-white/5"
                          title="Resolve"
                          aria-label={`Resolve alert for ${a.machine_id}`}
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between px-4 py-2.5 border-t border-white/10 bg-white/[0.02]">
                <button
                  onClick={markAllRead}
                  disabled={unresolved.length === 0}
                  className="text-xs font-medium text-slate-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Mark all resolved
                </button>
                <button
                  onClick={() => go('/anomaly-detection')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                >
                  View all <ExternalLink size={12} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Help */}
        <div className="relative">
          <button
            onClick={() => setMenu(menu === 'help' ? null : 'help')}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"
            aria-label="Help and platform guide"
            aria-expanded={menu === 'help'}
          >
            <HelpCircle size={20} />
          </button>

          {menu === 'help' && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-white/10 bg-[#0f172a] shadow-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <BookOpen size={15} className="text-cyan-400" /> Platform Guide
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Jump to the most-used workflows.</p>
              </div>
              <div className="p-2">
                {guideLinks.map((g) => (
                  <button
                    key={g.to}
                    onClick={() => go(g.to)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 transition"
                  >
                    <div className="text-sm font-medium text-slate-200">{g.label}</div>
                    <div className="text-xs text-slate-500">{g.desc}</div>
                  </button>
                ))}
              </div>
              <div className="px-2 pb-2">
                <button
                  onClick={() => go('/data-methods')}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 transition"
                >
                  <div className="text-sm font-medium text-slate-200">Data &amp; methods</div>
                  <div className="text-xs text-slate-500">How values are simulated, predicted and explained</div>
                </button>
              </div>
              <div className="px-4 py-3 border-t border-white/10 bg-white/[0.02]">
                <div className="text-xs text-slate-500">
                  API docs:{' '}
                  <a
                    href="/docs"
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 font-medium"
                  >
                    /docs
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => setMenu(menu === 'profile' ? null : 'profile')}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white/5 transition"
            aria-label="Account menu"
            aria-expanded={menu === 'profile'}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-[#0b1021] font-bold text-xs shadow-md">
              {(userName || 'Demo').charAt(0).toUpperCase()}
            </div>
            <ChevronDown size={14} className="hidden sm:block text-slate-500" />
          </button>

          {menu === 'profile' && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-white/10 bg-[#0f172a] shadow-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10">
                <div className="text-sm font-semibold text-white truncate">{userName || 'Demo Engineer'}</div>
                <div className="text-xs text-slate-500 truncate">{userEmail || 'demo@intellimaint.ai'}</div>
                <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-amber-400">
                  Demo account · not verified
                </div>
              </div>
              <div className="p-2">
                <button
                  onClick={() => go('/system-settings')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/5 hover:text-white"
                >
                  <Settings size={15} /> System settings
                </button>
                <button
                  onClick={() => go('/analytics-reports')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/5 hover:text-white"
                >
                  <FileText size={15} /> Reports & exports
                </button>
                <button
                  onClick={() => go('/anomaly-detection')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/5 hover:text-white"
                >
                  <ShieldAlert size={15} /> Alert center
                </button>
              </div>
              <div className="p-2 border-t border-white/10">
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10"
                >
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
