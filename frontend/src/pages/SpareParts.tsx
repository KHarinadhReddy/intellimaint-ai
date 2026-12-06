import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store'
import { fetchLowStock } from '../services/api'
import { Package, AlertTriangle, ShoppingCart, TrendingUp, RefreshCw, CheckCircle2 } from 'lucide-react'
import { Button } from '../components/Button'

export default function SpareParts() {
  const { spareParts, machines, predictions, fetchSpareParts: fsp } = useStore()
  const [lowStock, setLowStock] = useState<any[]>([])
  const [checking, setChecking] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const loadLowStock = async () => {
    setChecking(true)
    try {
      const res = await fetchLowStock()
      setLowStock(res.data.low_stock || [])
    } catch {
      setLowStock([])
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => {
    fsp()
    loadLowStock()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const refresh = async () => {
    setRefreshing(true)
    try {
      await Promise.all([fsp(), loadLowStock()])
    } finally {
      setRefreshing(false)
    }
  }

  const predictiveDemand = useMemo(() => {
    const atRisk = [...machines]
      .map((m) => ({ machine: m, prediction: predictions[m.machine_id]?.[0] ?? m.latest_prediction }))
      .filter((x) => x.prediction && ['critical', 'high', 'medium'].includes(x.prediction.risk_level))
      .sort((a, b) => (b.prediction?.failure_probability ?? 0) - (a.prediction?.failure_probability ?? 0))
      .slice(0, 4)

    return atRisk.map(({ machine, prediction }) => {
      const candidates = spareParts.filter((p: any) =>
        (p.compatible_machines || '').split(',').map((s: string) => s.trim()).includes(machine.machine_id),
      )
      const part = candidates[0] ?? spareParts.find((p: any) => p.stock_qty <= p.reorder_threshold) ?? spareParts[0]
      const risk = prediction?.risk_level ?? 'medium'
      const estNeed = Math.max(1, Math.ceil((prediction?.failure_probability ?? 0) / 35))
      return {
        part: part?.name ?? 'Recommended part',
        partId: part?.part_id ?? '—',
        driver: `${machine.machine_id} · ${Math.round(prediction?.failure_probability ?? 0)}% failure risk`,
        estNeed: `${estNeed} unit${estNeed > 1 ? 's' : ''}`,
        confidence: risk === 'critical' ? 'High' : risk === 'high' ? 'High' : 'Medium',
      }
    })
  }, [machines, predictions, spareParts])

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Spare Parts Management</h1>
          <p className="page-subtitle">Inventory intelligence and predictive parts demand</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
          onClick={refresh}
          loading={refreshing}
        >
          Refresh Inventory
        </Button>
      </div>

      <div className="card-grid-4">
        <div className="card">
          <div className="metric-label">Parts Tracked</div>
          <div className="metric-value">{spareParts.length}</div>
        </div>
        <div className="card">
          <div className="metric-label">Below Reorder Point</div>
          <div className="metric-value text-amber-400">{lowStock.length}</div>
        </div>
        <div className="card">
          <div className="metric-label">Machines at Risk</div>
          <div className="metric-value text-red-400">
            {machines.filter((m) => ['critical', 'high'].includes(predictions[m.machine_id]?.[0]?.risk_level ?? m.latest_prediction?.risk_level ?? '')).length}
          </div>
        </div>
        <div className="card">
          <div className="metric-label">Predicted Part Lines</div>
          <div className="metric-value text-cyan-400">{predictiveDemand.length}</div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title mb-4 flex items-center gap-2">
          <Package size={16} className="text-cyan-400" />
          Parts Inventory
        </h2>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Part ID</th>
                <th>Name</th>
                <th>Compatible Machines</th>
                <th className="text-right">Stock</th>
                <th className="text-right">Unit Cost</th>
                <th className="text-right">Threshold</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-secondary)]">
              {spareParts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    <Package size={24} className="mx-auto mb-2 opacity-50" />
                    No spare parts data.
                  </td>
                </tr>
              ) : (
                spareParts.map((p: any) => {
                  const low = p.stock_qty <= p.reorder_threshold
                  return (
                    <tr key={p.part_id} className={low ? 'bg-red-500/5' : ''}>
                      <td className="font-mono text-sm text-white">{p.part_id}</td>
                      <td className="text-sm text-slate-200">{p.name}</td>
                      <td className="text-sm text-slate-300 max-w-[220px] truncate">{p.compatible_machines || '—'}</td>
                      <td className={`font-mono text-sm text-right ${low ? 'text-red-400 font-bold' : 'text-white'}`}>{p.stock_qty}</td>
                      <td className="text-sm text-right text-slate-200">${p.unit_cost}</td>
                      <td className="text-sm text-right text-slate-400">{p.reorder_threshold}</td>
                      <td className="text-right">
                        <span className={`badge ${low ? 'badge-danger' : 'badge-success'}`}>
                          {low ? 'REORDER' : 'OK'}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="section-title flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-400" />
              Low Stock Alerts
            </h2>
            <Button
              variant="outline"
              size="sm"
              icon={<ShoppingCart size={14} className={checking ? 'animate-pulse' : ''} />}
              onClick={loadLowStock}
              loading={checking}
            >
              Recheck
            </Button>
          </div>
          <div className="space-y-2">
            {lowStock.length === 0 ? (
              <div className="empty-state py-8">
                <CheckCircle2 size={32} className="empty-state-icon text-emerald-500/50" />
                <p className="empty-state-title">No Low Stock Items</p>
                <p className="empty-state-desc">All parts are above their reorder thresholds.</p>
              </div>
            ) : (
              lowStock.map((p: any) => (
                <div key={p.part_id} className="p-3 rounded-lg bg-red-500/5 border border-red-500/20">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-white truncate">{p.name} ({p.part_id})</div>
                    <span className="badge badge-danger shrink-0">REORDER</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Stock: {p.stock_qty} / Threshold: {p.reorder_threshold}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="section-title flex items-center gap-2">
              <TrendingUp size={16} className="text-cyan-400" />
              Predictive Demand
            </h2>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider">Rule-based mapping</span>
          </div>
          <div className="space-y-3">
            {predictiveDemand.length === 0 ? (
              <div className="empty-state py-8">
                <CheckCircle2 size={32} className="empty-state-icon text-emerald-500/50" />
                <p className="empty-state-title">No Predicted Demand</p>
                <p className="empty-state-desc">No machine currently has a high enough risk to drive parts demand.</p>
              </div>
            ) : (
              predictiveDemand.map((d, i) => (
                <div key={`${d.partId}-${i}`} className="p-3 rounded-lg bg-[var(--bg-tertiary)]/50 border border-[var(--border-primary)]">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{d.part}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{d.partId}</div>
                    </div>
                    <span
                      className={`badge shrink-0 ${
                        d.confidence === 'High' ? 'badge-danger' : d.confidence === 'Medium' ? 'badge-warning' : 'badge-neutral'
                      }`}
                    >
                      {d.confidence}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">Driver: {d.driver}</div>
                  <div className="text-xs text-slate-400 mt-1">Estimated need: {d.estNeed}</div>
                </div>
              ))
            )}
          </div>
          <p className="text-xs text-slate-500 mt-4">
            Demand is derived from live failure-risk predictions and parts compatibility. Verify quantities before ordering.
          </p>
        </div>
      </div>
    </div>
  )
}
