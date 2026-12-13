import {
  ArrowUpRight,
  TrendingUp,
  BriefcaseBusiness,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import MetricCard from '../components/MetricCard'
import TransactionForm from '../components/TransactionForm'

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
  holdings: Holding[]
  allocation_by_type: AllocationItem[]
}
interface PerformancePoint {
  date: string
  portfolio_value: number
  return_pct: number
}
interface Holding {
  ticker: string
  name: string
  asset_type: string
  quantity: number
  latest_price: number
  market_value: number
  gain_loss: number
  return_pct: number
}

interface AllocationItem {
  asset_type: string
  market_value: number
  allocation_pct: number
}

interface Portfolio {
  id: number
  name: string
  base_currency: string
}

export default function Dashboard() {
    const [analytics, setAnalytics] = useState<PortfolioAnalytics | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [performance, setPerformance] = useState<PerformancePoint[]>([])
    const [performanceLoading, setPerformanceLoading] = useState(true)
    const [performanceError, setPerformanceError] = useState<string | null>(null)
    const holdings = analytics?.holdings ?? []
    const allocation = analytics?.allocation_by_type ?? []
    const [assetTypeFilter, setAssetTypeFilter] = useState('all')
    const [portfolios, setPortfolios] = useState<Portfolio[]>([])
    const [selectedPortfolioId, setSelectedPortfolioId] = useState(2)
    const [portfoliosError, setPortfoliosError] = useState<string | null>(null)
    const selectedPortfolio = portfolios.find((p) => p.id === selectedPortfolioId)
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const filteredPerformance = performance.filter(
      (point) =>
        (startDate === '' || point.date >= startDate) &&
        (endDate === '' || point.date <= endDate)
    )
    const [refreshKey, setRefreshKey] = useState(0) //transaction counter for refreshing data

    const filteredHoldings = holdings.filter((holding) =>
      assetTypeFilter === 'all' ||
      holding.asset_type === assetTypeFilter
    )
    const allocationColors = [
      '#2563EB',
      '#0D9488',
      '#F59E0B',
      '#8B5CF6',
      '#64748B',
    ]

    useEffect(() => {
      async function fetchPortfolios() {
        try {
          const response = await fetch('http://127.0.0.1:8000/portfolios')
          if (!response.ok) {
            throw new Error('Failed to fetch portfolios')
          }
          setPortfolios(await response.json())
        } catch (err) {
          setPortfoliosError(
            err instanceof Error ? err.message : 'Unable to load portfolios'
          )
        }
      }
      fetchPortfolios()
    }, [])

    useEffect(() => {
      let ignore = false
    async function fetchAnalytics() {
        try {
        const response = await fetch(
            `http://127.0.0.1:8000/portfolios/${selectedPortfolioId}/analytics`
        )
        if (!response.ok) {
            throw new Error('Failed to fetch portfolio analytics')
        }
        const data: PortfolioAnalytics = await response.json()
        if (!ignore) setAnalytics(data)
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : 'An unexpected error occurred'
          )
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    fetchAnalytics()
    return () => {
      ignore = true
    }
  }, [selectedPortfolioId, refreshKey])


    useEffect(() => {
      let ignore = false

      async function fetchPerformance() {
        try {
          const response = await fetch(
            `http://127.0.0.1:8000/portfolios/${selectedPortfolioId}/performance`
          )
          if (!response.ok) {
            throw new Error('Failed to fetch performance data')
          }
          const data: PerformancePoint[] = await response.json()
          if (!ignore) setPerformance(data)
        } catch (err) {
          if (!ignore) {
            setPerformanceError(
              err instanceof Error ? err.message : 'Unable to load performance'
            )
          }
        } finally {
          if (!ignore) setPerformanceLoading(false)
        }
      }

      fetchPerformance()
      return () => {
        ignore = true
      }
    }, [selectedPortfolioId, refreshKey])

  
  function handlePortfolioChange(id: number) {
    setSelectedPortfolioId(id)
    setAnalytics(null)
    setPerformance([])
    setLoading(true)
    setPerformanceLoading(true)
    setError(null)
    setPerformanceError(null)
    setAssetTypeFilter('all')
    setStartDate('')
    setEndDate('')
  }
  return (
    <div className="space-y-7 p-8">
      {/* Portfolio heading */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <label htmlFor="portfolio-select" className="text-sm text-slate-500">
            Your portfolio
          </label>
          <select
            id="portfolio-select"
            value={selectedPortfolioId}
            onChange={(event) => handlePortfolioChange(Number(event.target.value))}
            className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-2 text-lg font-semibold text-slate-800"
          >
            {portfolios.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-sm text-slate-500">
            Portfolio ID: {selectedPortfolioId} · Base currency:{' '}
            {selectedPortfolio?.base_currency ?? '—'}
          </p>
          {portfoliosError && (
            <p className="mt-1 text-sm text-red-600">{portfoliosError}</p>
          )}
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
            description={`Across ${holdings.length} holdings`}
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
          {/* Controls to filter the time chart */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600"> 
            <label>
              From{' '}
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-1"
              />
            </label>
            <label>
              To{' '}
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-1"
              />
            </label>
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('')
                  setEndDate('')
                }}
                className="font-medium text-blue-700 hover:text-blue-900"
              >
                Clear
              </button>
            )}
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
            ) : filteredPerformance.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No performance data for this range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={filteredPerformance}>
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
                    domain={['auto', 'auto']}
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

          {loading ? (
            <p className="mt-6 text-sm text-slate-500">
              Loading allocation...
            </p>
          ) : error ? (
            <p className="mt-6 text-sm text-red-600">
              Unable to load allocation.
            </p>
          ) : allocation.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              No allocation data available.
            </p>
          ) : (
            <>
              <div className="mt-4 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={allocation}
                      dataKey="market_value"
                      nameKey="asset_type"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {allocation.map((item, index) => (
                        <Cell
                          key={item.asset_type}
                          fill={allocationColors[index % allocationColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => money(Number(value))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-3 space-y-3">
                {allocation.map((item, index) => (
                  <div
                    key={item.asset_type}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            allocationColors[index % allocationColors.length],
                        }}
                      />
                      <span className="capitalize text-slate-700">
                        {item.asset_type}
                      </span>
                    </div>

                    <div className="text-right">
                      <span>{item.allocation_pct.toFixed(2)}%</span>
                      <span className="ml-2 text-xs text-slate-400">
                        {money(item.market_value)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
      <TransactionForm
        key={selectedPortfolioId}
        portfolioId={selectedPortfolioId}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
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

        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <label htmlFor="asset-filter" className="text-sm font-medium text-slate-600">
            Filter by asset type
          </label>

          <select
            id="asset-filter"
            value={assetTypeFilter}
            onChange={(event) => setAssetTypeFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="all">All assets</option>
            {[...new Set(holdings.map((holding) => holding.asset_type))].map((type) => (
              <option key={type} value={type}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-4 font-medium">Asset</th>
                <th className="px-6 py-4 font-medium">Asset type</th>
                <th className="px-6 py-4 font-medium">Quantity</th>
                <th className="px-6 py-4 font-medium">Latest price</th>
                <th className="px-6 py-4 font-medium">Market value</th>
                <th className="px-6 py-4 font-medium">Unrealized gain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    Loading holdings...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-red-600">
                    Unable to load holdings.
                  </td>
                </tr>
              ) : holdings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No holdings found.
                  </td>
                </tr>
              ) : (
                filteredHoldings.map((holding) => (
                  <tr key={holding.ticker} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-800">
                        {holding.ticker}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {holding.name}
                      </p>
                    </td>
                    <td className="px-6 py-4 capitalize text-slate-600">
                      {holding.asset_type}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {holding.quantity}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {money(holding.latest_price)}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-800">
                      {money(holding.market_value)}
                    </td>
                    <td className={`px-6 py-4 font-medium ${
                      holding.gain_loss >= 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}>
                      {holding.gain_loss >= 0 ? '+' : ''}
                      {money(holding.gain_loss)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
          <p className="text-xs text-slate-500">
            Showing {filteredHoldings.length} of {holdings.length} holdings
          </p>
          <button className="flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900">
            View holdings <ArrowUpRight size={15} />
          </button>
        </div>
      </section>
    </div>
  )
}