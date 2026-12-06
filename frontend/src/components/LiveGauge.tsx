export function LiveGauge({
  label,
  value,
  unit,
  color = 'text-cyan-400',
}: {
  label: string
  value: number
  unit: string
  color?: string
}) {
  return (
    <div className="card flex-1-safe min-w-0">
      <div className="flex justify-between items-start mb-1">
        <span className="metric-label">{label}</span>
        <span className={`text-xs font-bold ${color}`}>{unit}</span>
      </div>
      <div className="metric-value">{value != null ? value.toFixed(1) : '—'}</div>
      <div className="h-1.5 w-full bg-white/5 rounded-full mt-2 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-cyan-500 to-blue-600" style={{ width: '65%' }} />
      </div>
    </div>
  )
}