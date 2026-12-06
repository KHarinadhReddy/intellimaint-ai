import { useCallback, useEffect, useMemo, useState } from 'react'
import { useStore } from '../store'
import { LiveGauge } from '../components/LiveGauge'
import { fetchReadings } from '../services/api'
import { Button } from '../components/Button'
import { Monitor, Pause, Play, RefreshCw } from 'lucide-react'

const SENSORS = [
  { key: 'temperature', label: 'Temperature', unit: '°C', color: 'text-red-400' },
  { key: 'vibration', label: 'Vibration', unit: 'mm/s', color: 'text-orange-400' },
  { key: 'sound', label: 'Sound Level', unit: 'dB', color: 'text-amber-400' },
  { key: 'rpm', label: 'Motor RPM', unit: 'RPM', color: 'text-blue-400' },
  { key: 'pressure', label: 'Pressure', unit: 'bar', color: 'text-cyan-400' },
  { key: 'current', label: 'Current', unit: 'A', color: 'text-emerald-400' },
]

export default function LiveMonitoring() {
  const { machines, readings, selectedMachine, setSelectedMachine, setReadings, connected } = useStore()
  const [intervalMs, setIntervalMs] = useState(3000)
  const [paused, setPaused] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (!selectedMachine && machines[0]) setSelectedMachine(machines[0].machine_id)
  }, [machines, selectedMachine, setSelectedMachine])

  const machine = selectedMachine ? machines.find((m) => m.machine_id === selectedMachine) : null

  const series = useMemo(() => {
    if (!machine) return []
    return [...(readings[machine.machine_id] || [])].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    )
  }, [machine, readings])

  const latest = series.length > 0 ? series[series.length - 1] : machine?.latest_reading ?? null

  const poll = useCallback(async () => {
    if (!selectedMachine) return
    try {
      const res = await fetchReadings(selectedMachine, 1)
      if (res.data?.length) setReadings(selectedMachine, res.data)
    } catch {
      /* keep last known telemetry */
    }
  }, [selectedMachine, setReadings])

  useEffect(() => {
    if (paused || !selectedMachine) return
    poll()
    const iv = setInterval(poll, intervalMs)
    return () => clearInterval(iv)
  }, [paused, intervalMs, selectedMachine, poll])

  const refresh = async () => {
    setRefreshing(true)
    try {
      await poll()
    } finally {
      setRefreshing(false)
    }
  }

  const lastUpdated = latest?.timestamp ? new Date(latest.timestamp).toLocaleTimeString() : '—'

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Machine Monitoring</h1>
          <p className="page-subtitle">Real-time sensor telemetry with WebSocket updates</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 shrink-0">Polling interval</span>
          <select
            value={intervalMs}
            onChange={(e) => setIntervalMs(Number(e.target.value))}
            className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 shrink-0"
            aria-label="Telemetry polling interval"
          >
            <option value={1000}>1 second</option>
            <option value={3000}>3 seconds</option>
            <option value={5000}>5 seconds</option>
            <option value={10000}>10 seconds</option>
          </select>
          <Button
            variant={paused ? 'primary' : 'outline'}
            size="sm"
            icon={paused ? <Play size={14} /> : <Pause size={14} />}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? 'Resume' : 'Pause'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
            onClick={refresh}
            loading={refreshing}
          >
            Refresh
          </Button>
        </div>
      </div>

      {machine ? (
        <>
          <div className="card flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold shrink-0">
              {machine.machine_id}
            </div>
            <div className="flex-1-safe min-w-0">
              <div className="font-bold text-white text-lg truncate">{machine.name}</div>
              <div className="text-xs text-slate-400 truncate">
                {machine.machine_type} · {machine.location}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs shrink-0">
              <div>
                <div className="text-slate-500">Source</div>
                <div className="font-bold text-cyan-400">Simulated (live)</div>
              </div>
              <div>
                <div className="text-slate-500">Stream</div>
                <div className={`font-bold ${connected ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {connected ? 'Connected' : 'Offline'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Last update</div>
                <div className="font-bold text-slate-200 tabular-nums">{lastUpdated}</div>
              </div>
              <div>
                <div className="text-slate-500">Status</div>
                <div className={`font-bold capitalize ${paused ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {paused ? 'Paused' : 'Streaming'}
                </div>
              </div>
            </div>
          </div>

          <div className="card-grid-6">
            {SENSORS.map((s) => {
              const val = latest ? Number((latest as any)[s.key] ?? 0) : 0
              return <LiveGauge key={s.key} label={s.label} value={val} unit={s.unit} color={s.color} />
            })}
          </div>

          <div className="card min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <h2 className="section-title flex items-center gap-2">
                <Monitor size={16} className="text-cyan-400" /> Live Readings Trend
              </h2>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-cyan-400" /> Temperature</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-orange-500" /> Vibration</span>
                <span className="tabular-nums">{series.length} samples</span>
              </div>
            </div>
            <div className="h-64 w-full min-w-0">
              <TrendChart readings={series} />
            </div>
          </div>
        </>
      ) : (
        <div className="card empty-state h-96">
          <Monitor size={48} className="empty-state-icon" />
          <p className="empty-state-title">No Machine Selected</p>
          <p className="empty-state-desc">Choose a machine from the sidebar to view live telemetry.</p>
        </div>
      )}
    </div>
  )
}

function TrendChart({ readings }: { readings: any[] }) {
  const points = readings.slice(-60)
  if (points.length === 0) {
    return <div className="h-full flex items-center justify-center text-slate-500 text-sm">Waiting for telemetry…</div>
  }

  const temps = points.map((p) => Number(p.temperature) || 0)
  const vibs = points.map((p) => Number(p.vibration) || 0)
  const minT = Math.min(...temps)
  const maxT = Math.max(...temps)
  const minV = Math.min(...vibs)
  const maxV = Math.max(...vibs)
  const tSpan = Math.max(maxT - minT, 1)
  const vSpan = Math.max(maxV - minV, 1)

  return (
    <div className="flex items-end justify-between h-full w-full gap-1 px-1 min-w-0">
      {points.map((p, i) => {
        const tH = 18 + ((Number(p.temperature) - minT) / tSpan) * 62
        const vH = 10 + ((Number(p.vibration) - minV) / vSpan) * 50
        const label = p.timestamp ? new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
        return (
          <div
            key={p.id ?? `${p.timestamp}-${i}`}
            className="flex-1-safe flex flex-col items-center justify-end h-full group relative"
            title={`${label} · ${Number(p.temperature).toFixed(1)}°C · ${Number(p.vibration).toFixed(2)} mm/s`}
          >
            <div className="w-full flex items-end justify-center gap-[1px] h-full">
              <div className="flex-1 max-w-[8px] bg-gradient-to-t from-cyan-500 to-cyan-300 rounded-t-sm" style={{ height: `${tH}%` }} />
              <div className="flex-1 max-w-[8px] bg-gradient-to-t from-orange-600 to-orange-400 rounded-t-sm opacity-80" style={{ height: `${vH}%` }} />
            </div>
            <span className="text-[9px] text-slate-600 mt-1 truncate w-full text-center">
              {i % 8 === 0 ? label : ''}
            </span>
          </div>
        )
      })}
    </div>
  )
}
