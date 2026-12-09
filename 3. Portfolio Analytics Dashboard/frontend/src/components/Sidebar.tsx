import {
  LayoutDashboard,
  BriefcaseBusiness,
  ArrowLeftRight,
  ChartLine,
  ChartPie,
} from 'lucide-react'

const navigation = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Holdings', icon: BriefcaseBusiness },
  { label: 'Transactions', icon: ArrowLeftRight },
  { label: 'Performance', icon: ChartLine },
  { label: 'Allocation', icon: ChartPie },
]

type SidebarProps = {
  activePage: string
  onNavigate: (page: string) => void
}

export default function Sidebar({
  activePage,
  onNavigate,
}: SidebarProps) {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col bg-[#172B4D] text-white">
      <div className="border-b border-white/10 px-6 py-6">
        <div className="flex items-center gap-3">
          <ChartLine size={25} />
          <div>
            <h1 className="font-semibold">Portfolio Analytics</h1>
            <p className="text-xs text-blue-200">Research Dashboard</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-2 px-3 py-6">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-blue-200">
          Workspace
        </p>

        {navigation.map((item) => {
          const Icon = item.icon
          const isActive = activePage === item.label

          return (
            <button
              key={item.label}
              onClick={() => onNavigate(item.label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                isActive
                  ? 'bg-blue-500 text-white'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              <Icon size={19} />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="border-t border-white/10 px-6 py-4">
        <p className="text-xs text-blue-200">Portfolio Analytics</p>
        <p className="mt-1 text-xs text-blue-300">Demo environment</p>
      </div>
    </aside>
  )
}
