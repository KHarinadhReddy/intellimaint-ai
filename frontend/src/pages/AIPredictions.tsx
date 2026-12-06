import { useCallback, useEffect, useState } from 'react'
import { useStore } from '../store'
import { fetchPrediction, fetchPredictionHistory, fetchPredictionsSummary } from '../services/api'
import { Activity, Database, RefreshCw, X } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { Button } from '../components/Button'

export default function AIPredictions() {
  const { machines, predictions, setPredictions } = useStore()
  const [summary, setSummary] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [historyFor, setHistoryFor] = useState<string | null>(null)
  const [history, setHistory] = useState<any[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [summaryRes, ...predictionRes] = await Promise.all([
        fetchPredictionsSummary(),
        ...machines.map((m) => fetchPrediction(m.machine_id).catch(() => null)),
      ])
      setSummary(summaryRes.data)
      predictionRes.forEach((r, i) => {
        if (r?.data) setPredictions(machines[i].machine_id, [r.data])
      })
      setLastUpdated(new Date())
    } finally {
      setLoading(false)
    }
  }, [machines, setPredictions])

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [machines.length])

  const openHistory = async (machineId: string) => {
    setHistoryFor(machineId)
    setHistoryLoading(true)
    setHistory([])
    try {
      const res = await fetchPredictionHistory(machineId)
      const data = Array.isArray(res.data) ? res.data : res.data?.history ?? []
      setHistory(data)
    } finally {
      setHistoryLoading(false)
    }
  }

  const selectedPrediction = historyFor ? predictions[historyFor]?.[0] : null

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Predictions</h1>
          <p className="page-subtitle">Failure probability, risk classification, and model transparency</p>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="hidden sm:block text-xs text-slate-500">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            onClick={refresh}
            loading={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {summary && (
        <div className="card-grid-4">
          <div className="card">
            <div className="metric-label">Machines Analyzed</div>
            <div className="metric-value">{summary.total_machines}</div>
          </div>
          <div className="card">
            <div className="metric-label">Predicted Failures</div>
            <div className="metric-value text-red-400">{summary.predicted_failures}</div>
          </div>
          <div className="card">
            <div className="metric-label">Critical Risk</div>
            <div className="metric-value text-red-400">{summary.critical_risk}</div>
          </div>
          <div className="card">
            <div className="metric-label">Avg. Failure Prob.</div>
            <div className="metric-value">{summary.average_failure_probability}%</div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 card min-w-0">
          <h2 className="section-title mb-4 flex items-center gap-2">
            <Activity size={16} className="text-cyan-400" /> Failure Probability by Machine
          </h2>
          <div className="h-64 w-full min-w-0">
            <RiskChart machines={machines} />
          </div>
        </div>
        <div className="card min-w-0">
          <h2 className="section-title mb-4">Risk Distribution</h2>
          <div className="h-64 flex items-end gap-2 w-full px-4">
            {['Critical', 'High', 'Medium', 'Low'].map((level) => {
              const count = machines.filter((m) => {
                const p = predictions[m.machine_id]?.[0]
                return p?.risk_level === level.toLowerCase()
              }).length
              const h = Math.max((count / Math.max(machines.length, 1)) * 100, 6)
              return (
                <div key={level} className="flex-1-safe flex flex-col items-center justify-end h-full">
                  <span className="text-[10px] text-slate-400 mb-1">{count}</span>
                  <div
                    className={`w-full rounded-t-sm transition ${
                      level === 'Critical' ? 'bg-red-500' : level === 'High' ? 'bg-orange-500' : level === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ height: `${h}%` }}
                  />
                  <span className="text-[10px] text-slate-500 mt-1 truncate">{level}</span>
                </div>
              )
            })}
          </div>
          <p className="text-xs text-slate-500 mt-3">Model: RandomForest (trained) · Data source: simulated + historical</p>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h2 className="section-title">Per-Machine Predictions</h2>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Database size={12} /> Live prediction records
          </span>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Machine</th>
                <th>Failure Prob.</th>
                <th>Category</th>
                <th>Risk Level</th>
                <th>Confidence</th>
                <th>Data Source</th>
                <th className="text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-secondary)]">
              {machines.map((m) => {
                const p = predictions[m.machine_id]?.[0]
                const riskColor =
                  p?.risk_level === 'critical' ? 'text-red-400'
                  : p?.risk_level === 'high' ? 'text-orange-400'
                  : p?.risk_level === 'medium' ? 'text-amber-400'
                  : 'text-emerald-400'
                return (
                  <tr key={m.machine_id}>
                    <td className="font-mono text-sm text-white">{m.machine_id}</td>
                    <td className="font-mono text-sm font-bold text-white">{p ? Math.round(p.failure_probability) : '—'}%</td>
                    <td className="text-sm text-slate-300 capitalize">{p?.failure_category || 'normal'}</td>
                    <td className="text-sm">
                      {p ? <span className={`${riskColor} font-semibold capitalize`}>{p.risk_level}</span> : '—'}
                    </td>
                    <td className="text-sm text-slate-300">{p ? Math.round(p.confidence || 0) : '—'}%</td>
                    <td className="text-xs text-slate-500 capitalize">{p?.data_source || '—'}</td>
                    <td className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openHistory(m.machine_id)}>
                        View
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {historyFor && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryFor(null)
          }}
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-white/10 bg-[#0f172a] shadow-2xl">
            <div className="flex items-start justify-between gap-4 p-5 border-b border-white/10">
              <div className="min-w-0">
                <h2 id="history-title" className="text-lg font-bold text-white">
                  Prediction History — {historyFor}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedPrediction
                    ? `Latest: ${Math.round(selectedPrediction.failure_probability)}% failure probability · ${selectedPrediction.risk_level} risk`
                    : 'Historical model outputs for this machine'}
                </p>
              </div>
              <button
                onClick={() => setHistoryFor(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 shrink-0"
                aria-label="Close prediction history"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="h-56 w-full min-w-0 rounded-lg bg-[var(--bg-tertiary)]/40 p-2">
                {historyLoading ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">Loading history…</div>
                ) : history.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    No historical predictions recorded yet.
                  </div>
                ) : (
                  <HistoryChart history={history} />
                )}
              </div>

              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Computed</th>
                      <th className="text-right">Failure %</th>
                      <th>Risk</th>
                      <th className="text-right">Health</th>
                      <th className="text-right">RUL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.slice(0, 10).map((p: any, i: number) => (
                      <tr key={p.id ?? i}>
                        <td className="text-xs text-slate-400">
                          {p.computed_at ? new Date(p.computed_at).toLocaleString() : '—'}
                        </td>
                        <td className="text-right font-mono text-slate-200">{Math.round(p.failure_probability ?? 0)}%</td>
                        <td className="text-slate-300 capitalize">{p.risk_level ?? '—'}</td>
                        <td className="text-right font-mono text-slate-200">{Math.round(p.health_score ?? 0)}</td>
                        <td className="text-right font-mono text-slate-200">
                          {p.rul_hours != null ? `${Math.round(p.rul_hours)}h` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={() => setHistoryFor(null)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function HistoryChart({ history }: { history: any[] }) {
  const data = [...history]
    .slice(0, 40)
    .reverse()
    .map((p: any, i: number) => ({
      idx: i,
      prob: Number(p.failure_probability ?? 0),
      health: Number(p.health_score ?? 0),
      time: p.computed_at ? new Date(p.computed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
    }))

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
        <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} />
        <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} domain={[0, 100]} />
        <Tooltip
          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0' }}
        />
        <Line type="monotone" dataKey="prob" name="Failure %" stroke="#f87171" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="health" name="Health" stroke="#22d3ee" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

function RiskChart({ machines }: { machines: any[] }) {
  const data = machines.map((m) => ({
    name: m.machine_id,
    prob: m.latest_prediction?.failure_probability ?? 0,
    risk: m.latest_prediction?.risk_level ?? 'low',
  }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
        <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#94a3b8' }} />
        <Tooltip
          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0' }}
        />
        <Bar dataKey="prob" fill="#22d3ee" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
