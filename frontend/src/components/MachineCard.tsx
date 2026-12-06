import type { Machine } from '../types'

export function MachineCard({ machine, onSelect }: { machine: Machine; onSelect?: (id: string) => void }) {
  const pred = machine.latest_prediction
  const reading = machine.latest_reading
  const statusColor = machine.status === 'critical'
    ? 'badge-danger'
    : machine.status === 'warning'
    ? 'badge-warning'
    : 'badge-success'

  return (
    <div
      className="card hover:border-cyan-500/50 transition cursor-pointer group"
      onClick={() => onSelect?.(machine.machine_id)}
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2 flex-1-safe min-w-0">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate">{machine.machine_id}</span>
          <span className={`badge shrink-0 ${statusColor}`}>{machine.status}</span>
        </div>
        <div className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: machine.status === 'critical' ? '#ef4444' : machine.status === 'warning' ? '#f59e0b' : '#10b981' }} />
      </div>
      <h3 className="text-sm font-semibold text-white mb-1 truncate">{machine.name}</h3>
      <p className="text-xs text-slate-500 mb-3 truncate">{machine.machine_type}</p>

      <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
        <div className="bg-[var(--bg-tertiary)]/50 p-2 rounded-lg">
          <div className="metric-label">Health</div>
          <div className="metric-value">{pred ? Math.round(pred.health_score) : '—'}</div>
        </div>
        <div className="bg-[var(--bg-tertiary)]/50 p-2 rounded-lg">
          <div className="metric-label">Fail. Prob.</div>
          <div className="metric-value">{pred ? Math.round(pred.failure_probability) : '—'}%</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="bg-[var(--bg-tertiary)]/50 p-2 rounded-lg">
          <div className="metric-label">Temp</div>
          <div className="metric-value">{reading ? reading.temperature.toFixed(1) : '—'}°C</div>
        </div>
        <div className="bg-[var(--bg-tertiary)]/50 p-2 rounded-lg">
          <div className="metric-label">Vibration</div>
          <div className="metric-value">{reading ? reading.vibration.toFixed(1) : '—'} mm/s</div>
        </div>
        <div className="bg-[var(--bg-tertiary)]/50 p-2 rounded-lg">
          <div className="metric-label">RUL</div>
          <div className="metric-value">{pred && pred.rul_hours != null ? Math.round(pred.rul_hours) : '—'}h</div>
        </div>
      </div>
    </div>
  )
}