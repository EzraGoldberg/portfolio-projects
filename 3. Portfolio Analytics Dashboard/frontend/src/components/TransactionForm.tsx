import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

interface Asset { id: number; ticker: string; name: string }
interface Props { portfolioId: number; onSaved: () => void }

const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm'

export default function TransactionForm({ portfolioId, onSaved }: Props) {
  const [assets, setAssets] = useState<Asset[]>([])
  const [type, setType] = useState('buy')
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [assetId, setAssetId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState('')
  const [fees, setFees] = useState('0')
  const [message, setMessage] = useState('')
  const [messageIsError, setMessageIsError] = useState(false)
  const [saving, setSaving] = useState(false)
  const isTrade = type === 'buy' || type === 'sell'

  useEffect(() => {
    fetch('http://127.0.0.1:8000/assets')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setAssets)
      .catch(() => setMessage('Unable to load assets'))
  }, [])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setMessageIsError(false)
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/portfolios/${portfolioId}/transactions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transaction_type: type,
            transaction_date: date,
            asset_id: isTrade ? Number(assetId) : null,
            quantity,
            price: isTrade ? price : '1',
            fees: isTrade ? fees : '0',
          }),
        }
      )
      if (!response.ok) {
        const { detail } = await response.json()
        throw new Error(
          typeof detail === 'string'
            ? detail
            : detail.map((e: { msg: string }) => e.msg).join(', ')
        )
      }
      setQuantity('')
      setPrice('')
      setFees('0')
      setMessage('Transaction saved.')
      onSaved()
    } catch (err) {
      setMessageIsError(true)
      setMessage(err instanceof Error ? err.message : 'Unable to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="w-full font-semibold text-slate-800">New transaction</h3>
      <label className="grid text-sm">Type
        <select className={field} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="buy">Buy</option>
          <option value="sell">Sell</option>
          <option value="deposit">Deposit</option>
          <option value="withdrawal">Withdrawal</option>
        </select>
      </label>
      <label className="grid text-sm">Date
        <input className={field} type="date" required value={date}
          onChange={(e) => setDate(e.target.value)} />
      </label>
      {isTrade && (
        <label className="grid text-sm">Asset
          <select className={field} required value={assetId}
            onChange={(e) => setAssetId(e.target.value)}>
            <option value="">Select...</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>{a.ticker}</option>
            ))}
          </select>
        </label>
      )}
      <label className="grid text-sm">{isTrade ? 'Quantity' : 'Amount'}
        <input className={field} type="number" step="any" min="0" required
          value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      </label>
      {isTrade && (
        <>
          <label className="grid text-sm">Price
            <input className={field} type="number" step="any" min="0" required
              value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
          <label className="grid text-sm">Fees
            <input className={field} type="number" step="any" min="0" required
              value={fees} onChange={(e) => setFees(e.target.value)} />
          </label>
        </>
      )}
      <button disabled={saving}
        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {saving ? 'Saving...' : 'Save'}
      </button>
      <p 
        role="status" 
        className={`w-full text-sm ${messageIsError ? 'text-red-600' : 'text-emerald-700'}`}
      >
      {message}
      </p>
    </form>
  )
}