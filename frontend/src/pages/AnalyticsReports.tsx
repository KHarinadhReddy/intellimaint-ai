import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { exportCSV, exportAllCSV, exportPDF } from '../services/api'
import { Download, FileText, Save, RefreshCw, CheckCircle2, AlertTriangle, Activity, Wrench, ShieldAlert } from 'lucide-react'
import { Button } from '../components/Button'

export default function AnalyticsReports() {
  const {
    machines,
    alerts,
    fetchAlerts,
    spareParts,
    fetchSpareParts,
    workOrders,
    fetchWorkOrders,
    fetchMachines,
  } = useStore()
  const [exporting, setExporting] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(new Date())

  const flash = (tone: 'success' | 'error', text: string) => {
    setNotice({ tone, text })
    window.setTimeout(() => setNotice(null), 4000)
  }

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const refresh = async () => {
    setRefreshing(true)
    try {
      await Promise.all([fetchMachines(), fetchAlerts(), fetchSpareParts(), fetchWorkOrders()])
      setLastUpdated(new Date())
      flash('success', 'Analytics data refreshed from the platform.')
    } catch {
      flash('error', 'Could not refresh analytics. Check the backend connection.')
    } finally {
      setRefreshing(false)
    }
  }

  const handleExportCSV = async (machineId?: string) => {
    setExporting(machineId || 'all')
    try {
      const res = machineId ? await exportCSV(machineId) : await exportAllCSV()
      const blob = await res.data
      downloadBlob(blob, machineId ? `intellimaint_${machineId}_readings.csv` : 'intellimaint_all_readings.csv')
      flash('success', machineId ? `${machineId} readings exported as CSV.` : 'All machine readings exported as CSV.')
    } catch {
      flash('error', 'CSV export failed. Check that the backend is running.')
    } finally {
      setExporting(null)
    }
  }

  const handleExportPDF = async (machineId: string) => {
    setExporting(machineId)
    try {
      const res = await exportPDF(machineId)
      const blob = await res.data
      downloadBlob(blob, `intellimaint_${machineId}_report.pdf`)
      flash('success', `${machineId} PDF report downloaded.`)
    } catch {
      flash('error', 'PDF report export failed. Check that the backend is running.')
    } finally {
      setExporting(null)
    }
  }

  const analytics = useMemo(() => {
    const withPred = machines.filter((m) => m.latest_prediction)
    const avgHealth = withPred.length
      ? Math.round(withPred.reduce((sum, m) => sum + (m.latest_prediction?.health_score ?? 0), 0) / withPred.length)
      : 0
    const avgFailure = withPred.length
      ? Math.round(withPred.reduce((sum, m) => sum + (m.latest_prediction?.failure_probability ?? 0), 0) / withPred.length)
      : 0
    const openWorkOrders = workOrders.filter((w) => w.status !== 'completed' && w.status !== 'cancelled').length
    const plannedCost = workOrders.reduce((sum, w) => sum + (w.estimated_cost ?? 0), 0)
    const unresolved = alerts.filter((a) => !a.resolved).length
    return { avgHealth, avgFailure, openWorkOrders, plannedCost, unresolved }
  }, [machines, workOrders, alerts])

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics &amp; Reports</h1>
          <p className="page-subtitle">Export data, download PDF reports, and view cross-machine analytics</p>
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
            icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
            onClick={refresh}
            loading={refreshing}
          >
            Refresh Data
          </Button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
            notice.tone === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-300'
          }`}
          role="status"
        >
          {notice.tone === 'success' ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
          <span className="flex-1">{notice.text}</span>
          <button onClick={() => setNotice(null)} className="text-xs opacity-70 hover:opacity-100">Dismiss</button>
        </div>
      )}

      <div className="card-grid-4">
        <div className="card">
          <div className="metric-label">Total Machines</div>
          <div className="metric-value">{machines.length}</div>
        </div>
        <div className="card">
          <div className="metric-label">Active Alerts</div>
          <div className="metric-value text-red-400">{analytics.unresolved}</div>
        </div>
        <div className="card">
          <div className="metric-label">Work Orders</div>
          <div className="metric-value">{workOrders.length}</div>
        </div>
        <div className="card">
          <div className="metric-label">Spare Parts</div>
          <div className="metric-value">{spareParts.length}</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Data export */}
        <div className="lg:col-span-2 card min-w-0">
          <h2 className="section-title mb-2 flex items-center gap-2">
            <Download size={16} className="text-cyan-400" />
            Data Export (CSV)
          </h2>
          <p className="text-xs text-slate-500 mb-4">Download historical sensor readings and analytics.</p>
          <div className="space-y-2">
            <Button
              variant="primary"
              fullWidth
              onClick={() => handleExportCSV()}
              disabled={exporting !== null}
              loading={exporting === 'all'}
              icon={<Download size={16} />}
            >
              Export All Machine Readings (24h)
            </Button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {machines.map((m) => (
                <Button
                  key={m.machine_id}
                  variant="ghost"
                  fullWidth
                  onClick={() => handleExportCSV(m.machine_id)}
                  disabled={exporting !== null}
                  loading={exporting === m.machine_id}
                  icon={<Download size={14} />}
                  className="justify-start"
                >
                  <span className="truncate">{m.machine_id} · {m.name}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* PDF reports */}
        <div className="card min-w-0">
          <h2 className="section-title mb-2 flex items-center gap-2">
            <FileText size={16} className="text-blue-400" />
            PDF Machine Reports
          </h2>
          <p className="text-xs text-slate-500 mb-4">Health, predictions, alerts, and maintenance history.</p>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {machines.map((m) => (
              <Button
                key={m.machine_id}
                variant="ghost"
                fullWidth
                onClick={() => handleExportPDF(m.machine_id)}
                disabled={exporting !== null}
                loading={exporting === m.machine_id}
                icon={<Save size={14} />}
                className="justify-start"
              >
                <span className="truncate">{m.machine_id} · {m.name}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title mb-4">Cross-Machine Analytics</h2>
        <div className="card-grid-4">
          <AnalyticCard title="Avg. Machine Health" value={`${analytics.avgHealth}%`} icon={<Activity size={16} />} tone="text-emerald-400" />
          <AnalyticCard title="Avg. Failure Probability" value={`${analytics.avgFailure}%`} icon={<ShieldAlert size={16} />} tone={analytics.avgFailure > 50 ? 'text-red-400' : 'text-amber-400'} />
          <AnalyticCard title="Open Work Orders" value={String(analytics.openWorkOrders)} icon={<Wrench size={16} />} tone="text-cyan-400" />
          <AnalyticCard
            title="Planned Maintenance Cost"
            value={`$${analytics.plannedCost.toLocaleString()}`}
            icon={<FileText size={16} />}
            tone="text-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 mt-4">
          Aggregates are computed from live machine predictions, alerts, and maintenance records. Currency figures are estimates.
        </p>
      </div>
    </div>
  )
}

function AnalyticCard({ title, value, icon, tone }: { title: string; value: string; icon: React.ReactNode; tone: string }) {
  return (
    <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-tertiary)]/50 p-4 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="metric-label">{title}</div>
        <span className="text-slate-500 shrink-0">{icon}</span>
      </div>
      <div className={`text-xl font-bold tabular-nums mt-1 ${tone}`}>{value}</div>
    </div>
  )
}
