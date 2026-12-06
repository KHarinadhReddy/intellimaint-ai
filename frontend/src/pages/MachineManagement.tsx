import { useState, useMemo } from 'react'
import { useStore } from '../store'
import { fetchMachines, updateMachine } from '../services/api'
import { MachineCard } from '../components/MachineCard'
import { Search, Filter, SortAsc, SortDesc, ChevronDown } from 'lucide-react'
import { Button } from '../components/Button'

export default function MachineManagement() {
  const { machines, setMachines, selectedMachine, setSelectedMachine } = useStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'name' | 'status' | 'health' | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const filtered = useMemo(() => {
    let list = [...machines]
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(
        (m) => m.machine_id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q) || m.machine_type.toLowerCase().includes(q)
      )
    }
    if (statusFilter !== 'all') {
      list = list.filter((m) => m.status === statusFilter)
    }
    if (sortBy) {
      list.sort((a, b) => {
        let av: any, bv: any
        if (sortBy === 'name') { av = a.name; bv = b.name }
        if (sortBy === 'status') { av = a.status; bv = b.status }
        if (sortBy === 'health') {
          av = a.latest_prediction?.health_score ?? 0
          bv = b.latest_prediction?.health_score ?? 0
        }
        if (av < bv) return sortDir === 'asc' ? -1 : 1
        if (av > bv) return sortDir === 'asc' ? 1 : -1
        return 0
      })
    }
    return list
  }, [machines, search, statusFilter, sortBy, sortDir])

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">Machine Management</h1>
          <p className="page-subtitle">Monitor, search, and configure industrial assets</p>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col md:flex-row gap-4 mb-5">
          <div className="flex-1-safe min-w-0">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by machine ID, name, or type…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition"
              />
            </div>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 min-w-[150px] shrink-0"
          >
            <option value="all">All Status</option>
            <option value="normal">Normal</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
            <option value="offline">Offline</option>
          </select>
          <Button
            variant="ghost"
            size="sm"
            icon={<SortAsc size={16} />}
            onClick={() => {
              setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
              setSortBy(sortBy === 'health' ? null : 'health')
            }}
          >
            Sort by Health
          </Button>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th className="pb-3 font-semibold">Machine ID</th>
                <th className="pb-3 font-semibold">Name</th>
                <th className="pb-3 font-semibold">Type</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold">Criticality</th>
                <th className="pb-3 font-semibold">Health</th>
                <th className="pb-3 font-semibold">Fail. Prob.</th>
                <th className="pb-3 font-semibold">RUL</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-secondary)]">
              {filtered.map((m) => {
                const pred = m.latest_prediction
                const statusColor =
                  m.status === 'critical' ? 'text-red-400' : m.status === 'warning' ? 'text-amber-400' : 'text-emerald-400'
                const borderColor =
                  m.status === 'critical' ? 'border-red-500/30' : m.status === 'warning' ? 'border-amber-500/30' : 'border-emerald-500/30'
                const bgColor =
                  m.status === 'critical' ? 'bg-red-500' : m.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'
                return (
                  <tr key={m.machine_id} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-3 font-mono text-sm font-semibold text-white">{m.machine_id}</td>
                    <td className="py-3 text-sm text-slate-200 truncate max-w-[200px]">{m.name}</td>
                    <td className="py-3 text-sm text-slate-300">{m.machine_type}</td>
                    <td className="py-3 text-sm">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${borderColor}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${bgColor}`} />
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 text-sm text-slate-300 capitalize">{m.criticality}</td>
                    <td className="py-3 text-sm font-mono text-white tabular-nums">{pred ? Math.round(pred.health_score) : '—'}</td>
                    <td className="py-3 text-sm font-mono text-white tabular-nums">{pred ? Math.round(pred.failure_probability) : '—'}%</td>
                    <td className="py-3 text-sm font-mono text-white tabular-nums">{pred && pred.rul_hours != null ? Math.round(pred.rul_hours) : '—'}h</td>
                    <td className="py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedMachine(m.machine_id)}
                      >
                        View Details
                      </Button>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No machines match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedMachine && (
        <div className="card max-w-md">
          <h2 className="section-title mb-3">Machine Detail: {selectedMachine}</h2>
          <div className="space-y-3">
            <MachineCard
              machine={machines.find((m) => m.machine_id === selectedMachine)!}
              onSelect={(id) => setSelectedMachine(id)}
            />
            <div className="pt-3 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setSelectedMachine(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}