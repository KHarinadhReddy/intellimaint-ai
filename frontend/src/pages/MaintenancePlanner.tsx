import { useState, useEffect } from 'react'
import { useStore } from '../store'
import {
  fetchWorkOrders,
  createWorkOrder,
  updateWorkOrder,
  fetchTechnicians,
  fetchRecommendations,
} from '../services/api'
import { Calendar, Plus, ClipboardList, User, TrendingUp, Save, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react'
import { Button } from '../components/Button'

export default function MaintenancePlanner() {
  const {
    workOrders,
    technicians,
    machines,
    fetchWorkOrders: fwo,
    fetchTechnicians: ft,
    createWorkOrder: cwo,
    updateWorkOrderStatus: uws,
  } = useStore()
  const [newWo, setNewWo] = useState<any>({
    machine_id: '', title: '', activity: '', priority: 'medium',
    scheduled_date: '', technician_id: '', spare_parts: '', estimated_cost: 0, estimated_downtime: 4,
  })
  const [recs, setRecs] = useState<any>(null)
  const [recsLoading, setRecsLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const flash = (tone: 'success' | 'error', text: string) => {
    setNotice({ tone, text })
    window.setTimeout(() => setNotice(null), 4000)
  }

  const loadRecs = async () => {
    setRecsLoading(true)
    try {
      const r = await fetchRecommendations()
      setRecs(r.data.recommendations ?? r.data ?? [])
    } catch {
      setRecs([])
    } finally {
      setRecsLoading(false)
    }
  }

  useEffect(() => {
    fwo()
    ft()
    loadRecs()
  }, [fwo, ft])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const woId = 'WO-' + String(1000 + Math.floor(Math.random() * 9000))
      const payload = { ...newWo, wo_id: woId }
      if (!payload.scheduled_date) delete payload.scheduled_date
      if (payload.scheduled_date && payload.scheduled_date.length === 10) {
        payload.scheduled_date = `${payload.scheduled_date}T08:00:00`
      }
      await cwo(payload)
      setOpen(false)
      setNewWo({
        machine_id: '', title: '', activity: '', priority: 'medium',
        scheduled_date: '', technician_id: '', spare_parts: '', estimated_cost: 0, estimated_downtime: 4,
      })
      flash('success', `Work order ${woId} created and added to the schedule.`)
    } catch {
      flash('error', 'Could not create the work order. Check the backend connection and try again.')
    } finally {
      setCreating(false)
    }
  }

  const planFromRecommendation = (r: any) => {
    setNewWo({
      machine_id: r.machine_id,
      title: r.recommended_activity || `Maintenance for ${r.machine_id}`,
      activity: r.recommended_activity || '',
      priority: r.urgency === 'immediate' ? 'critical' : r.urgency === 'soon' ? 'high' : 'medium',
      scheduled_date: '',
      technician_id: '',
      spare_parts: '',
      estimated_cost: 0,
      estimated_downtime: 4,
    })
    setOpen(true)
  }

  const updateStatus = async (woId: string, status: string) => {
    try {
      await uws(woId, status)
      flash('success', `${woId} moved to ${status.replace(/_/g, ' ')}.`)
    } catch {
      flash('error', `Could not update ${woId}. Please retry.`)
    }
  }

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Maintenance Planner</h1>
          <p className="page-subtitle">Smart work orders, technician assignment, and scheduling</p>
        </div>
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => setOpen(true)}>
          Create Work Order
        </Button>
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

      {/* AI Recommendations */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-cyan-400" />
            <h2 className="section-title">AI Maintenance Recommendations</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw size={14} className={recsLoading ? 'animate-spin' : ''} />}
            onClick={loadRecs}
            loading={recsLoading}
          >
            Recompute
          </Button>
        </div>
        {recs && recs.length > 0 ? (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Machine</th>
                  <th>Fail. Prob.</th>
                  <th>RUL</th>
                  <th>Urgency</th>
                  <th>Recommended Activity</th>
                  <th className="text-right">Priority</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-secondary)]">
                {recs.slice(0, 8).map((r: any, i: number) => (
                  <tr key={`${r.machine_id}-${i}`}>
                    <td className="font-mono text-sm text-white">{r.machine_id}</td>
                    <td className="font-mono text-sm text-white">{r.failure_probability}%</td>
                    <td className="font-mono text-sm text-white">{r.rul_hours != null ? Math.round(r.rul_hours) : '—'}h</td>
                    <td className="text-sm">
                      <span className={`badge ${r.urgency === 'immediate' ? 'badge-danger' : r.urgency === 'soon' ? 'badge-warning' : 'badge-success'}`}>
                        {r.urgency}
                      </span>
                    </td>
                    <td className="text-sm text-slate-200">{r.recommended_activity}</td>
                    <td className="font-mono text-sm text-white text-right">{r.priority_score}</td>
                    <td className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => planFromRecommendation(r)}>
                        Plan
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : recsLoading ? (
          <div className="empty-state">
            <RefreshCw size={28} className="empty-state-icon animate-spin" />
            <p className="empty-state-title">Analyzing fleet condition</p>
            <p className="empty-state-desc">Generating ranked maintenance recommendations from live predictions.</p>
          </div>
        ) : (
          <div className="empty-state">
            <CheckCircle2 size={32} className="empty-state-icon text-emerald-500/50" />
            <p className="empty-state-title">No urgent recommendations</p>
            <p className="empty-state-desc">No machine currently exceeds the maintenance prioritization threshold.</p>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Work Order List */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title flex items-center gap-2">
              <ClipboardList size={16} className="text-cyan-400" />
              Work Orders
            </h2>
            <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={fwo}>
              Refresh
            </Button>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th className="pb-3">WO ID</th>
                  <th className="pb-3">Machine</th>
                  <th className="pb-3">Title</th>
                  <th className="pb-3">Priority</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Cost</th>
                  <th className="pb-3 text-center">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-secondary)]">
                {workOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      <ClipboardList size={24} className="mx-auto mb-2 opacity-50" />
                      No work orders yet. Create your first one.
                    </td>
                  </tr>
                ) : (
                  workOrders.map((wo) => (
                    <tr key={wo.wo_id} className="py-3">
                      <td className="font-mono text-sm text-white">{wo.wo_id}</td>
                      <td className="text-sm text-slate-200">{wo.machine_id}</td>
                      <td className="text-sm text-slate-300">{wo.title}</td>
                      <td className="text-sm text-slate-300 capitalize">{wo.priority}</td>
                      <td className="text-sm">
                        <span className={`badge ${
                          wo.status === 'completed' ? 'badge-success' :
                          wo.status === 'in_progress' ? 'badge-primary' :
                          wo.status === 'scheduled' ? 'badge-warning' : 'badge-danger'
                        }`}>
                          {wo.status}
                        </span>
                      </td>
                      <td className="font-mono text-sm text-white text-right">${wo.estimated_cost}</td>
                      <td className="text-center">
                        <select
                          value={wo.status}
                          onChange={(e) => updateStatus(wo.wo_id, e.target.value)}
                          className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                          aria-label={`Update status for ${wo.wo_id}`}
                        >
                          <option value="scheduled">Scheduled</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Technicians */}
        <div className="card">
          <h2 className="section-title mb-4">Technicians</h2>
          {technicians.length === 0 ? (
            <div className="empty-state py-8">
              <User size={32} className="empty-state-icon" />
              <p className="empty-state-title">No Technicians</p>
              <p className="empty-state-desc">Technician data will appear here when available.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {technicians.map((t: any) => (
                <div key={t.technician_id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-tertiary)]/50 border border-[var(--border-primary)]">
                  <div>
                    <div className="font-semibold text-white">{t.name}</div>
                    <div className="text-xs text-slate-500">{t.skill}</div>
                    <div className="text-xs text-slate-500">Load: {t.current_load}/{t.max_load}</div>
                  </div>
                  <span className={`badge ${t.availability ? 'badge-success' : 'badge-danger'}`}>
                    {t.availability ? 'Available' : 'Busy'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Work Order Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-wo-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
        >
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-primary)] rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 id="create-wo-title" className="text-white font-bold text-lg">Create Work Order</h2>
                <p className="text-xs text-slate-500 mt-0.5">Schedule maintenance and assign a technician.</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                aria-label="Close create work order"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  required
                  value={newWo.machine_id}
                  onChange={(e) => setNewWo({ ...newWo, machine_id: e.target.value })}
                  className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  aria-label="Machine"
                >
                  <option value="">Select machine…</option>
                  {machines.map((m) => (
                    <option key={m.machine_id} value={m.machine_id}>
                      {m.machine_id} · {m.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Work order title"
                  value={newWo.title}
                  onChange={(e) => setNewWo({ ...newWo, title: e.target.value })}
                  className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>
              <input
                placeholder="Activity (what will be done)"
                value={newWo.activity}
                onChange={(e) => setNewWo({ ...newWo, activity: e.target.value })}
                className="w-full bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <select
                  value={newWo.priority}
                  onChange={(e) => setNewWo({ ...newWo, priority: e.target.value })}
                  className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  aria-label="Priority"
                >
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
                </select>
                <input
                  type="date"
                  value={newWo.scheduled_date}
                  onChange={(e) => setNewWo({ ...newWo, scheduled_date: e.target.value })}
                  className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
                <select
                  value={newWo.technician_id}
                  onChange={(e) => setNewWo({ ...newWo, technician_id: e.target.value })}
                  className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  aria-label="Assign technician"
                >
                  <option value="">Technician</option>
                  {technicians.map((t: any) => (
                    <option key={t.technician_id} value={t.technician_id}>
                      {t.technician_id} · {t.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Cost $"
                  value={newWo.estimated_cost}
                  onChange={(e) => setNewWo({ ...newWo, estimated_cost: Number(e.target.value) || 0 })}
                  className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" icon={<Save size={16} />} disabled={creating}>
                  {creating ? 'Creating…' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}