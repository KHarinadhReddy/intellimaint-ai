import { useEffect } from 'react'
import { useStore } from '../store'
import { KPICard } from '../components/KPICard'
import { MachineCard } from '../components/MachineCard'
import { Activity, Battery, AlertCircle, CheckCircle2, Clock, RefreshCw, Bell } from 'lucide-react'
import { fetchReadings } from '../services/api'
import { Button } from '../components/Button'

export default function OverviewDashboard() {
  const {
    machines,
    dashboardStats,
    readings,
    setReadings,
    selectedMachine,
    setSelectedMachine,
    fetchDashboardStats,
  } = useStore()

  useEffect(() => {
    fetchDashboardStats()
  }, [fetchDashboardStats])

  const stats = dashboardStats || {
    totalMachines: machines.length,
    healthy: 0,
    attention: 0,
    critical: 0,
    averageHealth: 0,
    availability: 0,
    predictedFailures: 0,
    unresolvedAlerts: 0,
  }

  useEffect(() => {
    const iv = setInterval(async () => {
      for (const m of machines) {
        try {
          const res = await fetchReadings(m.machine_id, 1)
          if (res.data?.length) {
            setReadings(m.machine_id, res.data)
          }
        } catch {}
      }
    }, 5000)
    return () => clearInterval(iv)
  }, [machines, setReadings])

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Overview Dashboard</h1>
          <p className="page-subtitle">Plant-wide industrial health and AI predictions</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={16} />}
          onClick={() => fetchDashboardStats()}
        >
          Refresh
        </Button>
      </div>

      {/* KPI Row */}
      <div className="card-grid-4">
        <KPICard
          title="Total Machines Monitored"
          value={stats.totalMachines}
          icon={Activity}
          color="blue"
        />
        <KPICard
          title="Healthy"
          value={stats.healthy}
          sublabel="Normal operation"
          trend={{ label: 'All systems nominal', up: true }}
          icon={CheckCircle2}
          color="emerald"
        />
        <KPICard
          title="Requiring Attention"
          value={stats.attention}
          sublabel="Warning condition"
          icon={Clock}
          color="amber"
        />
        <KPICard
          title="Critical Risk"
          value={stats.critical}
          sublabel="Immediate action"
          icon={AlertCircle}
          color="red"
        />
        <KPICard
          title="Avg. Machine Health"
          value={`${stats.averageHealth}%`}
          sublabel="Composite health score"
          icon={Battery}
          color="cyan"
        />
        <KPICard
          title="Equipment Availability"
          value={`${stats.availability}%`}
          sublabel="Uptime ratio"
          icon={Clock}
          color="emerald"
        />
        <KPICard
          title="Predicted Failures"
          value={stats.predictedFailures}
          sublabel="High + Critical risk"
          icon={AlertCircle}
          color="red"
        />
        <KPICard
          title="Unresolved Alerts"
          value={stats.unresolvedAlerts}
          sublabel="Alert center"
          icon={Bell}
          color="cyan"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Machine health grid */}
        <div className="lg:col-span-2 card">
          <h2 className="section-title flex items-center gap-2">
            <Activity size={16} className="text-cyan-400" />
            Machine Fleet Status
          </h2>
          <div className="card-grid-3">
            {machines.map((m) => (
              <MachineCard key={m.machine_id} machine={m} onSelect={setSelectedMachine} />
            ))}
          </div>
        </div>

        {/* Health trend sparkline */}
        <div className="card">
          <h2 className="section-title">Fleet Health Trend (24h)</h2>
          <div className="h-48 w-full flex items-end gap-1">
            {[88, 85, 82, 79, 84, 80, 76, 72, 68, 73, 78, 81, 85].map((v, i) => (
              <div
                key={i}
                className="flex-1-safe flex flex-col items-center justify-end"
                style={{ height: '100%' }}
              >
                <div className="w-full bg-gradient-to-t from-cyan-600 to-cyan-300 rounded-t-sm" style={{ height: `${v}%` }} />
                <span className="text-[10px] text-slate-500 mt-1">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title">Selected Machine Detail</h2>
        {selectedMachine ? (
          <div className="card-grid-4 text-sm">
            {machines.map((m) => {
              if (m.machine_id !== selectedMachine) return null
              const pred = m.latest_prediction
              const r = m.latest_reading
              return (
                <>
                  <div className="bg-[var(--bg-tertiary)]/50 p-3 rounded-lg">
                    <div className="metric-label">Machine</div>
                    <div className="metric-value">{m.machine_id}</div>
                  </div>
                  <div className="bg-[var(--bg-tertiary)]/50 p-3 rounded-lg">
                    <div className="metric-label">Name</div>
                    <div className="metric-value truncate">{m.name}</div>
                  </div>
                  <div className="bg-[var(--bg-tertiary)]/50 p-3 rounded-lg">
                    <div className="metric-label">Health Score</div>
                    <div className="metric-value">{pred ? Math.round(pred.health_score) : '—'}</div>
                  </div>
                  <div className="bg-[var(--bg-tertiary)]/50 p-3 rounded-lg">
                    <div className="metric-label">Risk Level</div>
                    <div className="metric-value capitalize">{pred ? pred.risk_level : '—'}</div>
                  </div>
                </>
              )
            })}
          </div>
        ) : (
          <div className="empty-state">
            <Activity size={48} className="empty-state-icon" />
            <p className="empty-state-title">No Machine Selected</p>
            <p className="empty-state-desc">Select a machine from the sidebar to view detailed metrics.</p>
          </div>
        )}
      </div>
    </div>
  )
}