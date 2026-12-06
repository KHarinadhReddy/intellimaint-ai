import { useState, useEffect } from 'react'
import { useStore } from '../store'
import { fetchXAI } from '../services/api'
import { Target, Lightbulb, AlertTriangle, Info, RefreshCw } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Button } from '../components/Button'

export default function ExplainableAI() {
  const { machines, selectedMachine, setSelectedMachine } = useStore()
  const [explanation, setExplanation] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const machineId = selectedMachine || machines[0]?.machine_id

  useEffect(() => {
    if (!machineId) return
    let active = true
    setLoading(true)
    setError(null)
    fetchXAI(machineId)
      .then((r) => {
        if (active) setExplanation(r.data)
      })
      .catch(() => {
        if (active) setError('Unable to load explanation from the backend.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [machineId, refreshTick])

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Explainable AI (XAI)</h1>
          <p className="page-subtitle">Why the model predicts failure — SHAP feature contributions</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          onClick={() => setRefreshTick((t) => t + 1)}
          loading={loading}
          disabled={!machineId}
        >
          Recompute
        </Button>
      </div>

      <div className="card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3 shrink-0">
            <Target size={20} className="text-cyan-400" />
            <div>
              <div className="font-semibold text-white">Machine Selector</div>
              <div className="text-xs text-slate-500">Choose a machine to explain its prediction</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {machines.map((m) => (
              <Button
                key={m.machine_id}
                variant={machineId === m.machine_id ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setSelectedMachine(m.machine_id)}
              >
                {m.machine_id}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-96 flex items-center justify-center text-slate-500">
            <div className="w-8 h-8 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
            <span className="ml-3">Loading explanation…</span>
          </div>
        ) : error ? (
          <div className="empty-state h-96">
            <AlertTriangle size={40} className="empty-state-icon text-amber-500/60" />
            <p className="empty-state-title">Explanation unavailable</p>
            <p className="empty-state-desc">{error}</p>
            <Button variant="outline" size="sm" onClick={() => setRefreshTick((t) => t + 1)}>
              Try again
            </Button>
          </div>
        ) : explanation ? (
          <>
            <div className="grid gap-6 lg:grid-cols-4">
              <div className="lg:col-span-3 card">
                <h3 className="section-title mb-3">Feature Importance</h3>
                <div className="h-64 w-full min-w-0">
                  <FeatureChart features={explanation.top_features || []} />
                </div>
              </div>
              <div className="lg:col-span-1 space-y-3">
                <div className="card">
                  <div className="metric-label">SHAP Available</div>
                  <div className={`metric-value ${explanation.shap_available ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {explanation.shap_available ? 'Yes' : 'Fallback'}
                  </div>
                </div>
                <div className="card border-l-2 border-l-cyan-500">
                  <div className="metric-label">Data Source</div>
                  <div className="metric-value capitalize">{explanation.data_source}</div>
                </div>
              </div>
            </div>

            <div className="card mt-6">
              <h3 className="section-title mb-3">Human-Readable Explanation</h3>
              <div className="flex items-start gap-3">
                <Lightbulb size={20} className="text-amber-400 mt-0.5 shrink-0" />
                <div className="text-slate-200 leading-relaxed">
                  {explanation.explanation}
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3">
                {explanation.note}
              </p>
            </div>

            <div className="card mt-6">
              <h3 className="section-title mb-3">All Contributing Features</h3>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th className="pb-3">Feature</th>
                      <th className="pb-3 text-right">Value</th>
                      <th className="pb-3 text-right">SHAP Value</th>
                      <th className="pb-3 text-right">|SHAP|</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-secondary)]">
                    {(explanation.all_features || []).map((f: any, i: number) => (
                      <tr key={i} className="py-2">
                        <td className="text-sm text-slate-300 font-mono">{f.feature.replace(/_/g, ' ')}</td>
                        <td className="text-sm text-slate-200 text-right font-mono">{f.value}</td>
                        <td className={`text-sm text-right font-mono ${f.shap >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{f.shap >= 0 ? '+' : ''}{f.shap}</td>
                        <td className="text-sm text-right font-mono text-slate-400">{f.abs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="card h-96 flex flex-col items-center justify-center text-slate-500">
            <Info size={32} className="mb-3 opacity-50" />
            <p>Select a machine to view its explainability breakdown.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function FeatureChart({ features }: { features: any[] }) {
  const data = (features || []).slice(0, 6).reverse()
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 80, right: 20, top: 20, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
        <YAxis dataKey="feature" tick={{ fontSize: 11, fill: '#94a3b8' }} />
        <XAxis hide />
        <Tooltip
          contentStyle={{
            backgroundColor: '#0f172a',
            border: '1px solid #334155',
            borderRadius: '8px',
            color: '#e2e8f0',
          }}
        />
        <Bar dataKey="abs" fill="#22d3ee" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}