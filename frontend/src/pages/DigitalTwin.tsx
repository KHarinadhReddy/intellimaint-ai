import { useCallback, useEffect, useState } from 'react'
import { useStore } from '../store'
import { fetchTwinState, triggerScenario, fetchScenarioStatus } from '../services/api'
import { Box, Activity, Play, Pause, RefreshCw, AlertTriangle, Zap, RotateCcw } from 'lucide-react'
import { Button } from '../components/Button'

const COMPONENT_LABEL: Record<string, string> = {
  motor_housing: 'Motor Housing',
  bearing_drive: 'Drive Bearing',
  bearing_non_drive: 'Non-Drive Bearing',
  rotating_shaft: 'Rotating Shaft',
  gearbox: 'Gearbox',
  cooling_system: 'Cooling System',
}

const SCENARIOS = [
  { id: 'temperature_spike', label: 'Temperature +15%', desc: 'Cooling failure raises motor temperature.' },
  { id: 'vibration_surge', label: 'Vibration ×2', desc: 'Imbalance doubles vibration levels.' },
  { id: 'bearing_degradation', label: 'Bearing Degradation', desc: 'Gradual wear over 30 simulation ticks.' },
  { id: 'continuous_operation', label: 'Continuous +100h', desc: 'Run 100 more hours without maintenance.' },
  { id: 'delayed_maintenance', label: 'Maintenance Delayed 48h', desc: 'Postpone maintenance by 48 hours.' },
  { id: 'sensor_failure', label: 'Sensor Failure', desc: 'Simulate sensor disconnection.' },
]

export default function DigitalTwin() {
  const { twin, setTwin, selectedMachine, setSelectedMachine, machines, setActiveScenario } = useStore()
  const [scenario, setScenario] = useState<string>('normal')
  const [scenarioStatus, setScenarioStatus] = useState<any>(null)
  const [selectedComp, setSelectedComp] = useState<string>('motor_housing')
  const [triggering, setTriggering] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (!selectedMachine && machines[0]) setSelectedMachine(machines[0].machine_id)
  }, [machines, selectedMachine, setSelectedMachine])

  const activeScenario: string | null = scenarioStatus?.active_scenario ?? null
  const scenarioRunning = Boolean(activeScenario)

  const loadTwin = useCallback(async () => {
    if (!selectedMachine) return
    try {
      const res = await fetchTwinState(selectedMachine)
      setTwin(res.data)
    } catch {
      /* backend unreachable; keep last known twin state */
    }
  }, [selectedMachine, setTwin])

  const loadStatus = useCallback(async () => {
    try {
      const r = await fetchScenarioStatus()
      setScenarioStatus(r.data)
      setActiveScenario(r.data?.active_scenario ?? null)
    } catch {
      /* ignore polling errors */
    }
  }, [setActiveScenario])

  useEffect(() => {
    loadTwin()
    const iv = setInterval(loadTwin, 5000)
    return () => clearInterval(iv)
  }, [loadTwin])

  useEffect(() => {
    loadStatus()
    const iv = setInterval(loadStatus, 3000)
    return () => clearInterval(iv)
  }, [loadStatus])

  // Reflect an active scenario in the selector when the page loads.
  useEffect(() => {
    if (activeScenario) setScenario(activeScenario)
  }, [activeScenario])

  const handleScenario = async () => {
    if (!selectedMachine) return
    setTriggering(true)
    try {
      const next = activeScenario && scenario === 'normal' ? 'normal' : scenario
      const res = await triggerScenario(next, 30, selectedMachine)
      setScenarioStatus((s: any) => ({
        ...(s || {}),
        active_scenario: next === 'normal' ? null : next,
        scenario_total: 30,
        scenario_tick: next === 'normal' ? 0 : 0,
        ...res.data,
        status: res.data?.status,
      }))
      setActiveScenario(next === 'normal' ? null : next)
      setTimeout(() => {
        loadTwin()
        loadStatus()
      }, 1500)
    } finally {
      setTriggering(false)
    }
  }

  const refresh = async () => {
    setRefreshing(true)
    try {
      await Promise.all([loadTwin(), loadStatus()])
    } finally {
      setRefreshing(false)
    }
  }

  const stopScenario = async () => {
    if (!selectedMachine) return
    setTriggering(true)
    try {
      await triggerScenario('normal', 30, selectedMachine)
      setScenario('normal')
      setActiveScenario(null)
      setScenarioStatus((s: any) => ({
        ...(s || {}),
        active_scenario: null,
        scenario_tick: 0,
        scenario_total: 0,
      }))
      setTimeout(() => {
        loadTwin()
        loadStatus()
      }, 1500)
    } finally {
      setTriggering(false)
    }
  }

  const comp = twin?.components.find((c) => c.id === selectedComp) || twin?.components[0] || null
  const machineName = selectedMachine
    ? machines.find((m) => m.machine_id === selectedMachine)?.name ?? selectedMachine
    : 'No machine selected'

  const progress =
    scenarioStatus?.scenario_total > 0
      ? Math.min(100, Math.round((scenarioStatus.scenario_tick / scenarioStatus.scenario_total) * 100))
      : 0

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Digital Twin</h1>
          <p className="page-subtitle">Interactive equipment visualization with live component health</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMachine || ''}
            onChange={(e) => setSelectedMachine(e.target.value || null)}
            className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 min-w-[150px]"
            aria-label="Select machine"
          >
            {machines.map((m) => (
              <option key={m.machine_id} value={m.machine_id}>
                {m.machine_id} · {m.name}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
            onClick={refresh}
            loading={refreshing}
          >
            Refresh
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <Zap size={18} className="text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <div className="font-semibold text-white truncate">What-If Scenario Control</div>
              <div className="text-xs text-slate-500 truncate">
                {scenarioRunning
                  ? `Running ${activeScenario?.replace(/_/g, ' ')} · ${scenarioStatus?.scenario_tick ?? 0}/${scenarioStatus?.scenario_total ?? 30} ticks`
                  : 'Apply a simulated fault to observe degradation and model response'}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 min-w-[190px]"
              aria-label="Select scenario"
            >
              <option value="normal">Reset to Normal</option>
              <option value="bearing_degradation">Bearing Degradation</option>
              <option value="temperature_spike">Temperature Spike</option>
              <option value="vibration_surge">Vibration Surge</option>
              <option value="sensor_failure">Sensor Failure</option>
              <option value="continuous_operation">Continuous Operation (+100h)</option>
              <option value="delayed_maintenance">Maintenance Delayed (+48h)</option>
            </select>
            <Button
              variant={scenario === 'normal' ? 'outline' : 'primary'}
              onClick={handleScenario}
              loading={triggering}
              disabled={!selectedMachine}
              icon={scenario === 'normal' ? <RotateCcw size={16} /> : <Play size={16} />}
            >
              {scenario === 'normal' ? 'Reset Scenario' : 'Run Scenario'}
            </Button>
            {scenarioRunning && (
              <Button variant="danger" size="md" icon={<Pause size={16} />} onClick={stopScenario} loading={triggering}>
                Stop
              </Button>
            )}
          </div>
        </div>
        {scenarioRunning && (
          <div className="mt-4">
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-500 to-red-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Twin scene */}
        <div className="lg:col-span-3 card flex flex-col h-[560px] min-h-0 overflow-hidden p-0">
          <div className="h-12 bg-[var(--bg-tertiary)] border-b border-[var(--border-primary)] px-4 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Box size={16} className="text-cyan-400 shrink-0" />
              <span className="font-semibold text-white truncate">Virtual Equipment — {machineName}</span>
            </div>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                twin
                  ? twin.overall_health >= 75
                    ? 'badge-success'
                    : twin.overall_health >= 50
                    ? 'badge-warning'
                    : 'badge-danger'
                  : 'badge-neutral'
              }`}
            >
              {twin ? Math.round(twin.overall_health) : '—'}% Health
            </span>
          </div>
          <div className="flex-1 relative bg-[#05070f] overflow-hidden min-h-0">
            <TwinScene components={twin?.components || []} selectedComp={selectedComp} setSelectedComp={setSelectedComp} />
            {(!twin || twin.components.length === 0) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                <Box size={40} className="mb-2 opacity-50" />
                <p className="text-sm">Waiting for digital twin telemetry…</p>
              </div>
            )}
          </div>
        </div>

        {/* Component panel */}
        <div className="card flex flex-col h-[560px] min-h-0 overflow-hidden">
          <h2 className="section-title shrink-0">Component Details</h2>
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mt-3">
            {comp ? (
              <>
                <div className="flex items-start gap-3 shrink-0">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      comp.color === '#10b981'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : comp.color === '#f59e0b'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                        : comp.color === '#fb923c'
                        ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                        : 'bg-red-500/20 text-red-400 border border-red-500/40'
                    }`}
                  >
                    <Activity size={20} />
                  </div>
                  <div className="flex-1-safe min-w-0">
                    <div className="font-bold text-white truncate">{COMPONENT_LABEL[comp.id] || comp.id}</div>
                    <div className="text-xs text-slate-500 capitalize">{comp.type}</div>
                    {comp.fault && (
                      <span className="text-xs font-bold text-red-400 mt-1 flex items-center gap-1">
                        <AlertTriangle size={12} /> FAULT INDICATOR
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <StatRow label="Temperature" value={comp.temperature} unit="°C" />
                  <StatRow label="Vibration" value={comp.vibration} unit="mm/s" />
                  <StatRow label="Component Health" value={comp.health} unit="%" />
                  <StatRow label="Wear Level" value={comp.wear} unit="%" />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Condition</span>
                    <span className="text-white capitalize">{comp.condition?.replace(/_/g, ' ') || 'normal'}</span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition ${
                        comp.health >= 75 ? 'bg-emerald-500' : comp.health >= 50 ? 'bg-amber-500' : comp.health >= 25 ? 'bg-orange-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, comp.health))}%` }}
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Click any component node in the twin view to inspect its live condition.
                </p>
              </>
            ) : (
              <div className="empty-state h-full">
                <Box size={48} className="empty-state-icon" />
                <p className="empty-state-title">No Component Selected</p>
                <p className="empty-state-desc">Click a component in the twin view to see details.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scenario legend */}
      <div className="card">
        <h2 className="section-title mb-3">Available What-If Scenarios</h2>
        <div className="card-grid-3">
          {SCENARIOS.map((s) => {
            const selected = scenario === s.id
            return (
              <button
                key={s.id}
                onClick={() => setScenario(s.id)}
                aria-pressed={selected}
                className={`text-left p-3 rounded-lg border transition ${
                  selected
                    ? 'bg-cyan-600/15 border-cyan-500/50'
                    : 'bg-[var(--bg-tertiary)]/50 border-[var(--border-primary)] hover:border-cyan-500/30 hover:bg-[var(--bg-tertiary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-white">{s.label}</div>
                  {selected && <span className="text-[10px] text-cyan-400 font-semibold shrink-0">SELECTED</span>}
                </div>
                <div className="text-xs text-slate-500 mt-1">{s.desc}</div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function StatRow({ label, value, unit }: { label: string; value?: number; unit: string }) {
  return (
    <div className="bg-[var(--bg-tertiary)]/50 p-3 rounded-lg min-w-0">
      <div className="text-xs text-slate-400 truncate">{label}</div>
      <div className="font-bold text-white tabular-nums truncate">
        {value != null ? Number(value).toFixed(1) : '—'}
        {value != null ? unit : ''}
      </div>
    </div>
  )
}

function TwinScene({
  components,
  selectedComp,
  setSelectedComp,
}: {
  components: any[]
  selectedComp: string | null
  setSelectedComp: (id: string) => void
}) {
  const layout: Record<string, { x: number; y: number }> = {
    motor_housing: { x: 180, y: 160 },
    bearing_drive: { x: 290, y: 120 },
    bearing_non_drive: { x: 70, y: 120 },
    rotating_shaft: { x: 180, y: 280 },
    gearbox: { x: 180, y: 400 },
    cooling_system: { x: 320, y: 280 },
  }

  return (
    <svg className="w-full h-full" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Interactive equipment digital twin">
      <defs>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Machine frame */}
      <rect x="120" y="70" width="160" height="390" rx="12" fill="#0f172a" stroke="#334155" strokeWidth="2" />
      <rect x="130" y="80" width="140" height="44" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1" />
      <text x="200" y="106" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="700">
        EQUIPMENT FRAME
      </text>

      {/* Connecting lines (shaft / assemblies) */}
      <line x1="180" y1="180" x2="180" y2="260" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
      <line x1="180" y1="300" x2="180" y2="375" stroke="#475569" strokeWidth="3" strokeLinecap="round" />

      {components.map((c) => {
        const pos = layout[c.id]
        if (!pos) return null
        const isSel = selectedComp === c.id
        const color = c.color || '#10b981'
        const label = COMPONENT_LABEL[c.id] || c.id
        return (
          <g
            key={c.id}
            onClick={() => setSelectedComp(c.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setSelectedComp(c.id)
              }
            }}
            tabIndex={0}
            role="button"
            aria-label={`${label} — ${Math.round(c.health ?? 0)}% health`}
            className="cursor-pointer outline-none"
            transform={`translate(${pos.x},${pos.y})`}
          >
            <circle
              cx="0"
              cy="0"
              r="24"
              fill={color}
              fillOpacity={isSel ? 0.95 : 0.15}
              stroke={color}
              strokeWidth={isSel ? 3 : 1.5}
              filter={isSel ? 'url(#glow)' : undefined}
              className={`${c.fault ? 'animate-pulse' : ''} transition-all duration-300`}
            />
            <circle cx="0" cy="0" r="9" fill={color} fillOpacity={isSel ? 1 : 0.6} />
            <text x="0" y="42" textAnchor="middle" fill={isSel ? '#e2e8f0' : '#94a3b8'} fontSize="10" fontWeight="600">
              {label}
            </text>
            {c.fault && <circle cx="15" cy="-15" r="5" fill="#ef4444" className="animate-pulse" />}
          </g>
        )
      })}

      <text x="200" y="483" textAnchor="middle" fill="#64748b" fontSize="10">
        Green = Normal · Amber = Warning · Orange = High Risk · Red = Critical
      </text>
    </svg>
  )
}
