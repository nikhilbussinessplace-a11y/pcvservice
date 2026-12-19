import { useEffect, useState } from 'react'
import { fetchTicketsForUser, createTicket } from '../../services/admin/adminService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatDate } from '../../utils/format'
import { LifeBuoy } from 'lucide-react'

export default function SupportTickets() {
  const [tickets, setTickets] = useState(null)
  const [form, setForm] = useState({ subject: '', message: '', category: 'general' })
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const load = () => fetchTicketsForUser().then(setTickets).catch(() => setError('Could not load tickets.'))
  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await createTicket(form)
      setForm({ subject: '', message: '', category: 'general' })
      setSent(true)
      load()
    } catch (err) {
      setError(err.message || 'Could not submit the ticket.')
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Your tickets</h2>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
        {tickets === null ? (
          <p className="text-sm text-navy-500">Loading…</p>
        ) : tickets.length === 0 ? (
          <EmptyState icon={LifeBuoy} title="No tickets" description="Raise a ticket and our support team will respond here." />
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-navy-900">{t.subject}</p>
                <StatusBadge status={t.status} />
              </div>
              <p className="mt-1.5 text-sm text-navy-600">{t.message}</p>
              {t.admin_response && (
                <p className="mt-2 rounded-lg bg-navy-50 px-3 py-2 text-sm text-navy-700">Support: {t.admin_response}</p>
              )}
              <p className="mt-2 text-xs text-navy-400">{t.category} · {formatDate(t.created_at)}</p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={submit} className="card h-fit space-y-4 p-6 lg:sticky lg:top-20">
        <h3 className="text-base font-bold text-navy-900">Raise a new ticket</h3>
        <div>
          <label className="label">Subject *</label>
          <input required value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} className="input" />
        </div>
        <div>
          <label className="label">Category</label>
          <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="input">
            <option value="general">General</option>
            <option value="booking">Booking</option>
            <option value="payment">Payment</option>
            <option value="listing">Listing</option>
            <option value="corporate">Corporate</option>
          </select>
        </div>
        <div>
          <label className="label">Message *</label>
          <textarea required rows={4} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} className="input" />
        </div>
        {sent && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Ticket submitted — we will respond soon.</p>}
        <button type="submit" className="btn-primary w-full">Submit Ticket</button>
      </form>
    </div>
  )
}
