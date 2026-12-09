type MetricCardProps = {
  label: string
  value: string
  description: string
  positive?: boolean
}

export default function MetricCard({
  label,
  value,
  description,
  positive,
}: MetricCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>

      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-800">
        {value}
      </p>

      <p
        className={`mt-2 text-xs ${
          positive ? 'text-emerald-600' : 'text-slate-500'
        }`}
      >
        {description}
      </p>
    </div>
  )
}