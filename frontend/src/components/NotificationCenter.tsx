import { useStore } from '../store'
import { Bell, X, CheckCircle2, Clock } from 'lucide-react'

const severityColor: Record<string, string> = {
  critical: 'border-red-500 bg-red-500/10 text-red-400',
  high: 'border-orange-500 bg-orange-500/10 text-orange-400',
  medium: 'border-amber-500 bg-amber-500/10 text-amber-400',
  low: 'border-emerald-500 bg-emerald-500/10 text-emerald-400',
}

export default function NotificationCenter() {
  const { alerts, acknowledgeAlert, resolveAlert } = useStore()
  const unread = alerts.filter((a) => !a.resolved)

  return (
    <div className="fixed top-16 right-4 z-50 w-80 hidden md:block">
      <div className="glass-card p-3 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-white">Alert Center</h3>
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/30">
            {unread.length} Active
          </span>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {unread.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-sm">
              <Clock size={24} className="mx-auto mb-2 opacity-50" />
              All systems nominal
            </div>
          ) : (
            unread.slice(0, 6).map((a) => (
              <div key={a.id} className={`flex items-start gap-2 p-2 rounded-lg border ${severityColor[a.severity] || severityColor.medium}`}>
                <div className={'w-1.5 h-1.5 rounded-full mt-1 ' + (severityColor[a.severity]?.split(' ')[3] || 'bg-slate-500')} />
                <div className="flex-1">
                  <div className="text-xs font-bold">{a.machine_id}</div>
                  <div className="text-xs text-slate-300 truncate max-w-[200px]">{a.message}</div>
                </div>
                <div className="flex gap-1 ml-1">
                  <button
                    onClick={() => acknowledgeAlert(a.id)}
                    className="p-1 text-slate-400 hover:text-white"
                    title="Acknowledge"
                  >
                    <Clock size={14} />
                  </button>
                  <button
                    onClick={() => resolveAlert(a.id)}
                    className="p-1 text-slate-400 hover:text-emerald-400"
                    title="Resolve"
                  >
                    <CheckCircle2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
