import {
  ArrowUpRight,
  TrendingUp,
  BriefcaseBusiness,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import MetricCard from '../components/MetricCard'

const holdings = [
  { ticker: 'RY.TO', name: 'Royal Bank of Canada', quantity: 20, price: 156, value: 3120, gain: 120 },
  { ticker: 'TD.TO', name: 'Toronto-Dominion Bank', quantity: 30, price: 104, value: 3120, gain: 120 },
  { ticker: 'VFV.TO', name: 'Vanguard S&P 500 ETF', quantity: 40, price: 162, value: 6480, gain: 480 },
]

const allocation = [
  { label: 'Equities', value: 6240, percentage: 39.77 },
  { label: 'Funds', value: 6480, percentage: 41.30 },
  { label: 'Cash', value: 2970.15, percentage: 18.93 },
]

const money = (value: number) =>
  new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 2,
  }).format(value)

// tell TypeScript what data to expect
interface PortfolioAnalytics {
  total_value: number
  cash_balance: number
  invested_market_value: number
  unrealized_gain_loss: number
  unrealized_return_pct: number
}
interface PerformancePoint {
  date: string
  portfolio_value: number
  return_pct: number
}
export default function Dashboard() {
    const [analytics, setAnalytics] = useState<PortfolioAnalytics | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [performance, setPerformance] = useState<PerformancePoint[]>([])
    const [performanceLoading, setPerformanceLoading] = useState(true)
    const [performanceError, setPerformanceError] = useState<string | null>(null)

    useEffect(() => {
    async function fetchAnalytics() {
        try {
        const response = await fetch(
            'http://127.0.0.1:8000/portfolios/2/analytics'
        )

        if (!response.ok) {
            throw new Error('Failed to fetch portfolio analytics')
        }

        const data = await response.json()
        setAnalytics(data)
        } catch (err) {
        setError(
            err instanceof Error ? err.message : 'An unexpected error occurred'
        )
        } finally {
        setLoading(false)
        }
    }
    
    fetchAnalytics()
    }, [])

    useEffect(() => {
      async function fetchPerformance() {
        try {
          const response = await fetch(
            'http://127.0.0.1:8000/portfolios/2/performance'
          )

          if (!response.ok) {
            throw new Error('Failed to fetch performance data')
          }

          const data: PerformancePoint[] = await response.json()
          setPerformance(data)
        } catch (err) {
          setPerformanceError(
            err instanceof Error ? err.message : 'Unable to load performance'
          )
        } finally {
          setPerformanceLoading(false)
        }
      }

      fetchPerformance()
    }, [])

  return (
    <div className="space-y-7 p-8">
      {/* Portfolio heading */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Your portfolio</p>
          <h2 className="mt-1 text-2xl font-semibold text-slate-800">
            Sample Growth Portfolio
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Portfolio ID: 2 · Base currency: CAD
          </p>
        </div>

        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
          Synthetic sample data
        </span>
      </section>

      {/* Summary cards */}
      {loading ? (
        <p className="text-sm text-slate-500">
            Loading portfolio data...
        </p>
        ) : error ? (
        <p className="text-sm text-red-600">
            {error}
        </p>
        ) : analytics ? (
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
            label="Total portfolio value"
            value={money(analytics.total_value)}
            description="Including cash balance"
            />

            <MetricCard
            label="Unrealized gain"
            value={`${analytics.unrealized_gain_loss >= 0 ? '+' : ''}${money(analytics.unrealized_gain_loss)}`}
            description={`${analytics.unrealized_return_pct.toFixed(2)}% return on invested cost`}
            positive={analytics.unrealized_gain_loss >= 0}
            />

            <MetricCard
            label="Invested market value"
            value={money(analytics.invested_market_value)}
            description="Across 3 holdings"
            />

            <MetricCard
            label="Cash balance"
            value={money(analytics.cash_balance)}
            description="Available portfolio cash"
            />
        </section>
        ) : null}

      {/* Main dashboard content */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Performance placeholder */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-800">
                Portfolio performance
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Historical invested market value
              </p>
            </div>

            <TrendingUp className="text-emerald-600" size={21} />
          </div>

          <div className="mt-8 h-64">
            {performanceLoading ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Loading performance data...
              </div>
            ) : performanceError ? (
              <div className="flex h-full items-center justify-center text-sm text-red-600">
                {performanceError}
              </div>
            ) : performance.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No historical performance data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performance}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tickFormatter={(value) => `$${Number(value).toLocaleString('en-CA')}`}
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={85}
                  />
                  <Tooltip
                    formatter={(value) => money(Number(value))}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="portfolio_value"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Allocation */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-semibold text-slate-800">
            Asset allocation
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Portfolio value by category
          </p>

          <div className="mt-6 space-y-5">
            {allocation.map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {item.label}
                  </span>
                  <span className="text-slate-500">
                    {item.percentage.toFixed(2)}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>

                <p className="mt-1 text-xs text-slate-400">
                  {money(item.value)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Holdings table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h3 className="font-semibold text-slate-800">
              Top holdings
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Current portfolio positions
            </p>
          </div>

          <BriefcaseBusiness size={20} className="text-slate-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-4 font-medium">Asset</th>
                <th className="px-6 py-4 font-medium">Quantity</th>
                <th className="px-6 py-4 font-medium">Latest price</th>
                <th className="px-6 py-4 font-medium">Market value</th>
                <th className="px-6 py-4 font-medium">Unrealized gain</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {holdings.map((holding) => (
                <tr key={holding.ticker} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-800">
                      {holding.ticker}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {holding.name}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {holding.quantity}
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {money(holding.price)}
                  </td>

                  <td className="px-6 py-4 font-medium text-slate-800">
                    {money(holding.value)}
                  </td>

                  <td className="px-6 py-4 font-medium text-emerald-600">
                    +{money(holding.gain)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
          <p className="text-xs text-slate-500">
            Showing 3 of 3 holdings
          </p>
          <button className="flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900">
            View holdings <ArrowUpRight size={15} />
          </button>
        </div>
      </section>
    </div>
  )
}