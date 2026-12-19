import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMyBookings, cancelBooking } from '../../services/properties/propertyService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate } from '../../utils/format'
import { Building2, XCircle } from 'lucide-react'

export default function MyBookings() {
  const [bookings, setBookings] = useState(null)
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')

  const load = () => fetchMyBookings().then(setBookings).catch(() => setError('Could not load bookings.'))

  useEffect(() => { load() }, [])

  if (bookings === null) return <p className="text-sm text-navy-500">Loading bookings…</p>

  const filtered = filter === 'all'
    ? bookings
    : filter === 'pending'
      ? bookings.filter((b) => b.status === 'pending')
      : filter === 'confirmed'
        ? bookings.filter((b) => ['approved', 'completed'].includes(b.status))
        : bookings

  const cancel = async (id) => {
    await cancelBooking(id)
    load()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[['all', 'All'], ['pending', 'Pending requests'], ['confirmed', 'Confirmed'], ['history', 'History / cancelled']].map(([v, l]) => (
          <button
            key={v}
            onClick={() => setFilter(v)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              filter === v ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nothing here yet"
          description="Booking requests you submit will show up here with their current status."
          action={<Link to="/explore" className="btn-primary">Explore Properties</Link>}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={b.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/property/${b.property?.id}`} className="font-semibold text-navy-900 hover:underline">{b.property?.name}</Link>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-1 text-sm text-navy-500">
                  Room {b.room?.room_number} · {b.room?.room_type} sharing · {b.booking_type} booking
                </p>
                <p className="text-sm text-navy-500">
                  Check-in {formatDate(b.check_in_date)}{b.check_out_date ? ` · Check-out ${formatDate(b.check_out_date)}` : ''}
                </p>
                {b.owner_note && <p className="mt-1 rounded-lg bg-navy-50 px-3 py-1.5 text-xs text-navy-600">Owner: {b.owner_note}</p>}
              </div>
              <div className="flex flex-col items-end gap-2">
                <p className="text-lg font-bold text-navy-900">{formatCurrency(b.total_price)}</p>
                {b.status === 'pending' && (
                  <button onClick={() => cancel(b.id)} className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline">
                    <XCircle className="h-3.5 w-3.5" /> Cancel request
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
