import type { ElementType } from 'react'

export function KPICard({
  title,
  value,
  sublabel,
  trend,
  icon: Icon,
  color = 'cyan',
}: {
  title: string
  value: string | number
  sublabel?: string
  trend?: { label: string; up: boolean }
  icon?: ElementType
  color?: 'cyan' | 'blue' | 'emerald' | 'amber' | 'red'
}) {
  const colorMap: Record<string, string> = {
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    red: 'bg-red-500/10 text-red-400 border-red-500/30',
  }
  return (
    <div className="card flex-1-safe min-w-0">
      <div className="flex items-start justify-between">
        <div className="flex-1-safe min-w-0">
          <p className="metric-label">{title}</p>
          <div className="metric-value">{value}</div>
          {sublabel && <p className="metric-sublabel">{sublabel}</p>}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${colorMap[color]}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
      {trend && (
        <p className={`mt-2 text-xs font-medium flex items-center gap-1 ${trend.up ? 'text-emerald-400' : 'text-red-400'}`}>
          {trend.up ? '▲' : '▼'} {trend.label}
        </p>
      )}
    </div>
  )
}