import { useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import {
  LayoutDashboard, Monitor, Box, Activity, Target, ClipboardList, Package, Bot,
  FileText, Settings, ShieldAlert, Clock, Layout, Search, ChevronLeft,
  LogOut, Zap, X, BookOpen,
} from 'lucide-react'

const nav: { path: string; label: string; icon: React.ElementType }[] = [
  { path: '/dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
  { path: '/live-monitoring', label: 'Live Machine Monitoring', icon: Monitor },
  { path: '/machine-management', label: 'Machine Management', icon: Box },
  { path: '/digital-twin', label: 'Digital Twin', icon: Layout },
  { path: '/ai-predictions', label: 'AI Predictions', icon: Activity },
  { path: '/remaining-useful-life', label: 'Remaining Useful Life', icon: Clock },
  { path: '/anomaly-detection', label: 'Anomaly Detection', icon: ShieldAlert },
  { path: '/explainable-ai', label: 'Explainable AI', icon: Target },
  { path: '/maintenance-planner', label: 'Maintenance Planner', icon: ClipboardList },
  { path: '/spare-parts', label: 'Spare Parts', icon: Package },
  { path: '/ai-copilot', label: 'AI Maintenance Copilot', icon: Bot },
  { path: '/analytics-reports', label: 'Analytics & Reports', icon: FileText },
  { path: '/system-settings', label: 'System Settings', icon: Settings },
  { path: '/data-methods', label: 'Data & Methods', icon: BookOpen },
]

const statusDot: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  warning: 'bg-amber-500',
  medium: 'bg-amber-500',
  normal: 'bg-emerald-500',
  low: 'bg-emerald-500',
}

export default function Sidebar() {
  const {
    sidebarOpen,
    setSidebarOpen,
    selectedMachine,
    setSelectedMachine,
    machines,
    activeScenario,
    connected,
    logoutDemo,
  } = useStore()
  const [machineQuery, setMachineQuery] = useState('')
  const navigate = useNavigate()

  const filteredMachines = useMemo(() => {
    const q = machineQuery.trim().toLowerCase()
    if (!q) return machines
    return machines.filter(
      (m) =>
        m.machine_id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.machine_type.toLowerCase().includes(q),
    )
  }, [machines, machineQuery])

  const closeOnMobile = () => setSidebarOpen(false)

  const handleSignOut = () => {
    // Demo auth only: clear the local session marker and return to the login screen.
    setSelectedMachine(null)
    closeOnMobile()
    logoutDemo()
    navigate('/')
  }

  return (
    <>
      {sidebarOpen && (
        <button
          type="button"
          onClick={closeOnMobile}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          aria-label="Close navigation overlay"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full w-64 flex-col bg-[#0a0f1c] border-r border-white/10">
          {/* Brand */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-white/5 shrink-0">
            <button
              onClick={() => {
                navigate('/dashboard')
                closeOnMobile()
              }}
              className="flex items-center gap-2 min-w-0 rounded-lg focus-visible:ring-2 focus-visible:ring-cyan-500"
            >
              <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-[#0b1021] font-bold text-xs shadow-lg">
                IM
              </div>
              <span className="font-bold text-lg tracking-tight text-white truncate">
                IntelliMaint<span className="text-cyan-400">AI</span>
              </span>
            </button>
            <button
              onClick={closeOnMobile}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition shrink-0 lg:hidden"
              aria-label="Close sidebar"
            >
              <ChevronLeft size={18} />
            </button>
          </div>

          {/* Connection status */}
          <div className="px-3 pt-3 shrink-0">
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                connected
                  ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-400'
                  : 'border-slate-500/25 bg-slate-500/5 text-slate-400'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`} />
              <span className="font-medium truncate">{connected ? 'Telemetry connected' : 'Telemetry offline'}</span>
            </div>
            {activeScenario && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                <Zap size={13} className="shrink-0" />
                <span className="truncate capitalize">Scenario: {activeScenario.replace(/_/g, ' ')}</span>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1 min-h-0">
            {/* Search */}
            <div className="px-1 mb-2">
              <div className="relative w-full">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={machineQuery}
                  onChange={(e) => setMachineQuery(e.target.value)}
                  placeholder="Search machines…"
                  aria-label="Search machines"
                  className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-9 py-2 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition"
                />
                {machineQuery && (
                  <button
                    onClick={() => setMachineQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-500 hover:text-white"
                    aria-label="Clear machine search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Nav */}
            <nav className="space-y-0.5" aria-label="Primary">
              {nav.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={closeOnMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      isActive
                        ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-600/40 shadow-[0_0_12px_rgba(34,211,238,0.15)]'
                        : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
                    }`
                  }
                >
                  <item.icon size={18} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
            </nav>

            {/* Scenario control */}
            <div className="mt-4 pt-3 border-t border-white/10">
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-2 px-3">Simulation</div>
              <button
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-white/10 text-sm text-slate-300 hover:bg-white/5 hover:border-cyan-600/40 hover:text-white transition"
                onClick={() => {
                  navigate('/digital-twin')
                  closeOnMobile()
                }}
              >
                <Zap size={18} className="text-cyan-400 shrink-0" />
                <span className="truncate">Scenario Control</span>
              </button>
            </div>

            {/* Machine selector */}
            <div className="mt-4 pt-3 border-b border-white/10 pb-4">
              <div className="flex items-center justify-between mb-2 px-3">
                <h3 className="text-xs text-slate-500 uppercase tracking-wider">
                  Machines {filteredMachines.length !== machines.length && `(${filteredMachines.length})`}
                </h3>
                <button
                  onClick={() => setSelectedMachine(null)}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/5"
                  title="Clear selection"
                  aria-label="Clear selected machine"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="space-y-1">
                {filteredMachines.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-slate-500">No machines match.</p>
                ) : (
                  filteredMachines.map((m) => {
                    const sel = selectedMachine === m.machine_id
                    const dot = statusDot[m.status] || 'bg-slate-500'
                    return (
                      <button
                        key={m.machine_id}
                        onClick={() => {
                          setSelectedMachine(m.machine_id)
                          closeOnMobile()
                        }}
                        title={`${m.machine_id} — ${m.name}`}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                          sel
                            ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-600/50'
                            : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                        <span className="flex-1 min-w-0 text-left">
                          <span className="block font-medium truncate">{m.machine_id}</span>
                          <span className="block text-xs text-slate-500 truncate">{m.name}</span>
                        </span>
                        <span className="text-[10px] uppercase tracking-wide text-slate-500 shrink-0 capitalize">
                          {m.status}
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          </div>

          {/* Sign out */}
          <div className="p-3 border-t border-white/5 shrink-0">
            <button
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-white/10 text-sm text-red-400 hover:bg-red-500/10 hover:border-red-500/30 transition"
              onClick={handleSignOut}
            >
              <LogOut size={18} className="shrink-0" />
              <span>Sign Out</span>
            </button>
            <p className="text-[10px] text-slate-600 text-center mt-2">IntelliMaint AI v1.0.0</p>
          </div>
        </div>
      </aside>
    </>
  )
}
