import { Bell, ChevronDown } from 'lucide-react'

type TopbarProps = {
  title: string
}

export default function Topbar({ title }: TopbarProps) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">
          {title}
        </h2>
        <p className="text-sm text-slate-500">
          Portfolio management and analytics
        </p>
      </div>

      <div className="flex items-center gap-5">
        <button
          aria-label="Notifications"
          className="text-slate-500 hover:text-slate-800"
        >
          <Bell size={20} />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-800">
            D
          </div>
          <span className="text-sm font-medium text-slate-700">
            Demo User
          </span>
          <ChevronDown size={16} className="text-slate-400" />
        </div>
      </div>
    </header>
  )
}