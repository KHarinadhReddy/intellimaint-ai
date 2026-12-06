import { useEffect } from 'react'
import { useStore } from '../store'
import { fetchAlerts, acknowledgeAlert, resolveAlert } from '../services/api'
import { ShieldAlert, Bell, Clock, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from '../components/Button'

export default function AnomalyDetection() {
  const { alerts, fetchAlerts: fa, acknowledgeAlert: aa, resolveAlert: ra } = useStore()

  useEffect(() => {
    fa()
  }, [fa])

  const severityColor: Record<string, string> = {
    critical: 'bg-red-500/10 text-red-400 border-red-500/30',
    high: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
    medium: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    low: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  }

  const unresolved = alerts.filter((a) => !a.resolved)

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Anomaly Detection & Alert Center</h1>
          <p className="page-subtitle">Isolation Forest detection + rule-based alerting</p>
        </div>
        <Button variant="primary" icon={<RefreshCw size={16} />} onClick={fa}>
          Refresh Alerts
        </Button>
      </div>

      <div className="card-grid-4">
        {['critical', 'high', 'medium', 'low'].map((sev) => {
          const count = unresolved.filter((a) => a.severity === sev).length
          return (
            <div key={sev} className="card">
              <div className="flex justify-between items-start mb-2">
                <div className="text-xs font-semibold text-white capitalize">{sev}</div>
                <div className="metric-value">{count}</div>
              </div>
              <div className="metric-label">unresolved</div>
            </div>
          )
        })}
      </div>

      <div className="card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <h2 className="section-title">Alert History</h2>
          <Button variant="ghost" size="sm" onClick={fa} icon={<RefreshCw size={14} />}>
            Refresh
          </Button>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th className="pb-3">Time</th>
                <th className="pb-3">Machine</th>
                <th className="pb-3">Severity</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">Message</th>
                <th className="pb-3">Cause</th>
                <th className="pb-3 text-right">Action</th>
                <th className="pb-3 text-center">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-secondary)]">
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    <Bell size={24} className="mx-auto mb-2 opacity-50" />
                    <p>No alerts. All systems nominal.</p>
                  </td>
                </tr>
              ) : (
                alerts.slice(0, 30).map((a) => (
                  <tr key={a.id} className="py-3">
                    <td className="font-mono text-xs text-slate-300">{new Date(a.timestamp).toLocaleString()}</td>
                    <td className="font-mono text-sm text-white">{a.machine_id}</td>
                    <td className="text-sm">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${severityColor[a.severity]}`}>
                        {a.severity}
                      </span>
                    </td>
                    <td className="text-sm text-slate-300 capitalize">{a.alert_type}</td>
                    <td className="text-sm text-slate-200 truncate max-w-[300px]">{a.message}</td>
                    <td className="text-xs text-slate-500">{a.possible_cause || '—'}</td>
                    <td className="text-right">
                      <Button
                        variant={a.resolved ? 'success' : 'primary'}
                        size="sm"
                        onClick={() => resolveAlert(a.id)}
                        disabled={a.resolved}
                      >
                        {a.resolved ? 'Resolved' : 'Resolve'}
                      </Button>
                    </td>
                    <td className="text-center">
                      {a.resolved ? (
                        <CheckCircle2 size={16} className="text-emerald-400 mx-auto" />
                      ) : (
                        <div className="flex gap-1 justify-center">
                          <Button variant="ghost" size="sm" icon={<Clock size={14} />} onClick={() => aa(a.id)} title="Acknowledge" />
                          <Button variant="primary" size="sm" icon={<CheckCircle2 size={14} />} onClick={() => ra(a.id)} title="Resolve" />
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}