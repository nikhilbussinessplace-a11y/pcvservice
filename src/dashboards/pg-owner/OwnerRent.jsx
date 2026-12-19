import { useEffect, useState } from 'react'
import { fetchRentRecords, recordRentPayment, addRentRecord, fetchMyTenants } from '../../services/owner/ownerService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate, todayISO } from '../../utils/format'
import { AlertCircle, CalendarClock, Wallet } from 'lucide-react'

export function OwnerRent() {
  const [records, setRecords] = useState(null)
  const [tenants, setTenants] = useState([])
  const [msg, setMsg] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ tenant_id: '', amount: 0, due_date: todayISO() })

  const load = () => Promise.all([fetchRentRecords(), fetchMyTenants()])
    .then(([r, t]) => { setRecords(r); setTenants(t) })
    .catch(() => setMsg({ ok: false, text: 'Could not load rent records.' }))
  useEffect(() => { load() }, [])

  if (records === null) return <p className="text-sm text-navy-500">Loading rent records…</p>

  const today = todayISO()
  const display = records.map((r) => ({
    ...r,
    effectiveStatus: r.status === 'pending' && r.due_date < today ? 'overdue' : r.status,
  }))
  const overdue = display.filter((r) => r.effectiveStatus === 'overdue')
  const upcoming = display.filter((r) => r.status === 'pending' && r.due_date >= today)
  const paid = display.filter((r) => r.status === 'paid')

  const pay = async (r) => {
    await recordRentPayment(r.id, { paidDate: today, method: 'Manual' })
    setMsg({ ok: true, text: `Payment of ${formatCurrency(r.amount)} recorded for ${r.tenant?.full_name}.` })
    load()
  }

  const add = async (e) => {
    e.preventDefault()
    const tenant = tenants.find((t) => t.id === form.tenant_id)
    if (!tenant) return
    await addRentRecord({ tenant_id: tenant.id, property_id: tenant.property_id, amount: Number(form.amount), due_date: form.due_date, status: 'pending' })
    setShowAdd(false)
    load()
    setMsg({ ok: true, text: 'Rent record added.' })
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center justify-between"><p className="text-sm text-navy-500">Overdue</p><AlertCircle className="h-5 w-5 text-red-400" /></div>
          <p className="mt-2 text-2xl font-bold text-red-600">{formatCurrency(overdue.reduce((s, r) => s + r.amount, 0))}</p>
          <p className="text-xs text-navy-400">{overdue.length} record(s)</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between"><p className="text-sm text-navy-500">Upcoming due</p><CalendarClock className="h-5 w-5 text-amber-400" /></div>
          <p className="mt-2 text-2xl font-bold text-navy-900">{formatCurrency(upcoming.reduce((s, r) => s + r.amount, 0))}</p>
          <p className="text-xs text-navy-400">{upcoming.length} record(s)</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between"><p className="text-sm text-navy-500">Collected (all time)</p><Wallet className="h-5 w-5 text-emerald-400" /></div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{formatCurrency(paid.reduce((s, r) => s + r.amount, 0))}</p>
          <p className="text-xs text-navy-400">{paid.length} payment(s)</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-navy-900">Rent Records</h2>
        {tenants.length > 0 && <button onClick={() => setShowAdd((s) => !s)} className="btn-primary !py-2">Add rent record</button>}
      </div>

      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      {showAdd && (
        <form onSubmit={add} className="card grid gap-4 p-6 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label">Tenant *</label>
            <select required value={form.tenant_id} onChange={(e) => {
              const t = tenants.find((x) => x.id === e.target.value)
              setForm((f) => ({ ...f, tenant_id: e.target.value, amount: t?.monthly_rent || 0 }))
            }} className="input">
              <option value="">Select tenant</option>
              {tenants.filter((t) => t.status === 'active').map((t) => (
                <option key={t.id} value={t.id}>{t.full_name} · {t.property?.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Amount *</label>
            <input type="number" required min="0" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Due date *</label>
            <input type="date" required value={form.due_date} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} className="input" />
          </div>
          <button type="submit" className="btn-primary sm:col-span-4">Add Record</button>
        </form>
      )}

      {display.length === 0 ? (
        <EmptyState title="No rent records" description="Add monthly rent records for your tenants to track payment status." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Due date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Paid on</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {display.map((r) => (
                <tr key={r.id} className="border-b border-navy-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-900">{r.tenant?.full_name}</p>
                    <p className="text-xs text-navy-400">{r.property?.name} · Room {r.tenant?.room?.room_number}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-navy-900">{formatCurrency(r.amount)}</td>
                  <td className="px-4 py-3 text-navy-600">{formatDate(r.due_date)}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.effectiveStatus} /></td>
                  <td className="px-4 py-3 text-navy-600">{r.paid_date ? formatDate(r.paid_date) : '—'}</td>
                  <td className="px-4 py-3">
                    {r.status !== 'paid' && (
                      <button onClick={() => pay(r)} className="btn-primary !py-1.5 !text-xs">Record payment</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
