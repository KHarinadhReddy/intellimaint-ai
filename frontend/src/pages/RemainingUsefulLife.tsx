import { useCallback, useEffect, useState } from 'react'
import { useStore } from '../store'
import { fetchRUL, fetchRULSummary } from '../services/api'
import { Download, RefreshCw, Activity } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Button } from '../components/Button'

export default function RemainingUsefulLife() {
  const { machines, predictions, setPredictions } = useStore()
  const [summary, setSummary] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [summaryRes, ...rulRes] = await Promise.all([
        fetchRULSummary().catch(() => null),
        ...machines.map((m) => fetchRUL(m.machine_id).catch(() => null)),
      ])
      if (summaryRes) setSummary(summaryRes.data)
      rulRes.forEach((r, i) => {
        if (r?.data) {
          setPredictions(machines[i].machine_id, [
            { ...r.data, machine_id: machines[i].machine_id, computed_at: new Date().toISOString() },
          ])
        }
      })
    } finally {
      setLoading(false)
    }
  }, [machines, setPredictions])

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [machines.length])

  const exportRulCsv = () => {
    const rows = [
      ['machine_id', 'machine_name', 'rul_hours', 'rul_days', 'risk_level'],
      ...machines.map((m) => {
        const p = predictions[m.machine_id]?.[0]
        const hours = p?.rul_hours ?? ''
        return [
          m.machine_id,
          `"${m.name.replace(/"/g, '""')}"`,
          hours === '' ? '' : Math.round(Number(hours)),
          hours === '' ? '' : (Number(hours) / 24).toFixed(1),
          p?.risk_level ?? '',
        ]
      }),
    ]
    const csv = rows.map((r) => r.join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `intellimaint_rul_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Remaining Useful Life (RUL)</h1>
          <p className="page-subtitle">LSTM-based estimation of time-to-failure for each machine</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            onClick={refresh}
            loading={loading}
          >
            Refresh
          </Button>
          <Button variant="ghost" size="sm" icon={<Download size={16} />} onClick={exportRulCsv}>
            Export CSV
          </Button>
        </div>
      </div>

      {summary && (
        <div className="card-grid-4">
          <div className="card">
            <div className="metric-label">Avg. RUL (Hours)</div>
            <div className="metric-value text-cyan-400">{summary.average_rul_hours}</div>
            <div className="metric-sublabel">{summary.average_rul_days} days</div>
          </div>
          <div className="card">
            <div className="metric-label">Machines Tracked</div>
            <div className="metric-value">{summary.total_machines}</div>
          </div>
          <div className="card">
            <div className="metric-label">Critical RUL (&lt;72h)</div>
            <div className="metric-value text-red-400">{summary.machines_critical_rul}</div>
          </div>
          <div className="card">
            <div className="metric-label">Model</div>
            <div className="metric-value">LSTM</div>
            <div className="metric-sublabel">PyTorch · Trained</div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 card">
          <h2 className="section-title mb-4 flex items-center gap-2">
            <Activity size={16} className="text-cyan-400" />
            RUL Degradation Curves
          </h2>
          <div className="h-72 w-full min-w-0">
            <RULChart machines={machines} predictions={predictions} />
          </div>
        </div>
        <div className="card">
          <h2 className="section-title mb-4">RUL by Machine</h2>
          {machines.map((m) => {
            const p = predictions[m.machine_id]?.[0]
            const hours = p?.rul_hours ?? 0
            const days = (hours / 24).toFixed(1)
            const critical = hours < 72
            const warning = hours < 168
            return (
              <div key={m.machine_id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-tertiary)]/50 border border-[var(--border-primary)] mb-2">
                <div className="flex-1-safe min-w-0">
                  <div className="font-semibold text-white truncate">{m.machine_id}</div>
                  <div className="text-xs text-slate-500 truncate">{m.name}</div>
                </div>
                <div className="flex-1 h-2 bg-white/10 rounded-full mx-4 overflow-hidden shrink-0">
                  <div className={'h-full rounded-full transition ' + (critical ? 'bg-red-500' : warning ? 'bg-amber-500' : 'bg-emerald-500')} style={{ width: Math.min(hours / 500, 1) * 100 + '%' }} />
                </div>
                <div className="text-right shrink-0 ml-4">
                  <div className={`font-mono font-bold text-sm ${critical ? 'text-red-400' : warning ? 'text-amber-400' : 'text-emerald-400'}`}>{hours}h</div>
                  <div className="text-xs text-slate-500">{days} days</div>
                </div>
              </div>
            )
          })}
          <p className="text-xs text-slate-500 mt-4">Model: LSTM (PyTorch) · Data source: trained on historical degradation trajectories</p>
        </div>
      </div>
    </div>
  )
}

function RULChart({ machines, predictions }: { machines: any[]; predictions: any }) {
  const data = machines.map((m, i) => {
    const p = predictions[m.machine_id]?.[0]
    const hours = p?.rul_hours ?? 500
    return { name: m.machine_id, rul: hours }
  })
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#0f172a',
            border: '1px solid #334155',
            borderRadius: '8px',
            color: '#e2e8f0',
          }}
        />
        <Line type="monotone" dataKey="rul" stroke="#22d3ee" strokeWidth={3} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}