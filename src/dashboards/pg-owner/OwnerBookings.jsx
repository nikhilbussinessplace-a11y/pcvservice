import { useEffect, useState } from 'react'
import { fetchPropertyBookings, respondToBooking } from '../../services/owner/ownerService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate } from '../../utils/format'
import { CalendarClock } from 'lucide-react'

export function OwnerBookings() {
  const [bookings, setBookings] = useState(null)
  const [filter, setFilter] = useState('all')
  const [msg, setMsg] = useState(null)

  const load = () => fetchPropertyBookings().then(setBookings).catch(() => setMsg({ ok: false, text: 'Could not load bookings.' }))
  useEffect(() => { load() }, [])

  if (bookings === null) return <p className="text-sm text-navy-500">Loading bookings…</p>

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter)

  const respond = async (id, status) => {
    await respondToBooking(id, status, status === 'approved' ? 'Approved — welcome aboard!' : 'Sorry, this request could not be accommodated.')
    setMsg({ ok: true, text: `Booking ${status}.` })
    load()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[['all', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled']].map(([v, l]) => (
          <button
            key={v}
            onClick={() => setFilter(v)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${filter === v ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {msg && <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">{msg.text}</p>}

      {filtered.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No bookings in this view" description="Customer booking requests for your properties appear here." />
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={b.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-900">{b.customer?.full_name || 'Customer'}</p>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-1 text-sm text-navy-600">{b.property?.name} · Room {b.room?.room_number} · {b.room?.room_type}</p>
                <p className="text-sm text-navy-500">
                  {b.booking_type} · Check-in {formatDate(b.check_in_date)}{b.check_out_date ? ` · Check-out ${formatDate(b.check_out_date)}` : ''}
                </p>
                {b.customer?.phone && <p className="text-xs text-navy-400">Contact: {b.customer.phone}</p>}
                {b.message && <p className="mt-1 rounded-lg bg-navy-50 px-3 py-1.5 text-xs text-navy-600">"{b.message}"</p>}
              </div>
              <div className="flex flex-col items-end gap-2">
                <p className="text-lg font-bold text-navy-900">{formatCurrency(b.total_price)}</p>
                {b.status === 'pending' && (
                  <div className="flex gap-2">
                    <button onClick={() => respond(b.id, 'approved')} className="btn-primary !py-2 !text-xs">Approve</button>
                    <button onClick={() => respond(b.id, 'rejected')} className="btn-danger !py-2 !text-xs">Reject</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
