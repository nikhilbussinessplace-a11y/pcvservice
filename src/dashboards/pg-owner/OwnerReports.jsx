import { useEffect, useState } from 'react'
import { fetchRentRecords, fetchMyProperties } from '../../services/owner/ownerService'
import { formatCurrency, todayISO } from '../../utils/format'
import { IndianRupee, TrendingUp, PieChart, Wallet } from 'lucide-react'

function SimpleBarChart({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="flex h-48 items-end gap-2">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
          <span className="text-[10px] font-medium text-navy-500">{d.value ? Math.round(d.value / 1000) + 'k' : ''}</span>
          <div
            className="w-full rounded-t-lg bg-sky-soft-500 transition-all"
            style={{ height: `${Math.max(4, (d.value / max) * 100)}%` }}
            title={`${d.label}: ${d.value}`}
          />
          <span className="text-[10px] text-navy-400">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export function OwnerReports() {
  const [rents, setRents] = useState(null)
  const [properties, setProperties] = useState([])
  const [year, setYear] = useState(new Date().getFullYear())

  useEffect(() => {
    Promise.all([fetchRentRecords(), fetchMyProperties()])
      .then(([r, p]) => { setRents(r); setProperties(p) })
      .catch(() => {})
  }, [])

  if (rents === null) return <p className="text-sm text-navy-500">Loading reports…</p>

  const paid = rents.filter((r) => r.status === 'paid')
  const pending = rents.filter((r) => r.status !== 'paid')

  const monthly = []
  for (let m = 0; m < 12; m++) {
    const key = `${year}-${String(m + 1).padStart(2, '0')}`
    const total = paid.filter((r) => r.paid_date?.startsWith(key)).reduce((s, r) => s + r.amount, 0)
    monthly.push({ label: new Date(year, m, 1).toLocaleString('en', { month: 'short' }), value: total })
  }

  const yearTotal = paid.filter((r) => r.paid_date?.startsWith(String(year))).reduce((s, r) => s + r.amount, 0)
  const thisMonth = paid.filter((r) => r.paid_date?.startsWith(todayISO().slice(0, 7))).reduce((s, r) => s + r.amount, 0)
  const pendingTotal = pending.reduce((s, r) => s + r.amount, 0)

  const totalBeds = properties.reduce((s, p) => s + (p.total_beds || 0), 0)
  const availBeds = properties.reduce((s, p) => s + (p.available_beds || 0), 0)
  const occupancy = totalBeds ? Math.round(((totalBeds - availBeds) / totalBeds) * 100) : 0

  const byProperty = properties.map((p) => ({
    name: p.name,
    value: paid.filter((r) => r.property?.id === p.id).reduce((s, r) => s + r.amount, 0),
  }))
  const maxProp = Math.max(...byProperty.map((p) => p.value), 1)

  const years = [new Date().getFullYear(), new Date().getFullYear() - 1]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card p-5">
          <IndianRupee className="h-5 w-5 text-emerald-500" />
          <p className="mt-2 text-sm text-navy-500">This month</p>
          <p className="text-2xl font-bold text-navy-900">{formatCurrency(thisMonth)}</p>
        </div>
        <div className="card p-5">
          <TrendingUp className="h-5 w-5 text-sky-soft-500" />
          <p className="mt-2 text-sm text-navy-500">Year {year}</p>
          <p className="text-2xl font-bold text-navy-900">{formatCurrency(yearTotal)}</p>
        </div>
        <div className="card p-5">
          <PieChart className="h-5 w-5 text-navy-400" />
          <p className="mt-2 text-sm text-navy-500">Occupancy</p>
          <p className="text-2xl font-bold text-navy-900">{occupancy}%</p>
        </div>
        <div className="card p-5">
          <Wallet className="h-5 w-5 text-amber-500" />
          <p className="mt-2 text-sm text-navy-500">Pending rent</p>
          <p className="text-2xl font-bold text-navy-900">{formatCurrency(pendingTotal)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-navy-900">Monthly collection — {year}</h2>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="input !w-auto !py-1.5 text-sm">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <div className="card p-6">
        <SimpleBarChart data={monthly} />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold text-navy-900">Property-wise earnings (year {year})</h2>
        {byProperty.length === 0 ? (
          <p className="text-sm text-navy-500">No properties yet.</p>
        ) : (
          <div className="space-y-3">
            {byProperty.map((p) => (
              <div key={p.name} className="card p-4">
                <div className="flex items-center justify-between text-sm">
                  <p className="font-medium text-navy-900">{p.name}</p>
                  <p className="font-semibold text-navy-900">{formatCurrency(p.value)}</p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy-50">
                  <div className="h-full rounded-full bg-sky-soft-500" style={{ width: `${(p.value / maxProp) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
