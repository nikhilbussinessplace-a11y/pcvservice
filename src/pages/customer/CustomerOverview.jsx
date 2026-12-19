import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { fetchMyBookings } from '../../services/properties/propertyService'
import { fetchMyInquiries } from '../../services/venues/venueService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate } from '../../utils/format'
import { Building2, Landmark, CalendarCheck, ArrowRight } from 'lucide-react'

export default function CustomerOverview() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [inquiries, setInquiries] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([fetchMyBookings().catch(() => []), fetchMyInquiries().catch(() => [])])
      .then(([b, i]) => { setBookings(b); setInquiries(i) })
      .finally(() => setLoading(false))
  }, [user])

  if (loading) return <p className="text-sm text-navy-500">Loading your dashboard…</p>

  const pending = bookings.filter((b) => b.status === 'pending')
  const confirmed = bookings.filter((b) => ['approved', 'completed'].includes(b.status))

  const stats = [
    { label: 'Pending requests', value: pending.length, icon: CalendarCheck, to: '/dashboard/bookings' },
    { label: 'Confirmed bookings', value: confirmed.length, icon: Building2, to: '/dashboard/bookings' },
    { label: 'Corporate inquiries', value: inquiries.length, icon: Landmark, to: '/dashboard/corporate' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="card group p-5 transition-shadow hover:shadow-card-hover">
            <div className="flex items-center justify-between">
              <p className="text-sm text-navy-500">{s.label}</p>
              <s.icon className="h-5 w-5 text-navy-300 transition-colors group-hover:text-sky-soft-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-navy-900">{s.value}</p>
          </Link>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold text-navy-900">Recent bookings</h2>
        {bookings.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No bookings yet"
            description="Browse PGs and co-living spaces to make your first booking request."
            action={<Link to="/explore" className="btn-primary">Explore Properties</Link>}
          />
        ) : (
          <div className="space-y-3">
            {bookings.slice(0, 4).map((b) => (
              <Link key={b.id} to="/dashboard/bookings" className="card flex flex-wrap items-center justify-between gap-3 p-4 transition-shadow hover:shadow-card-hover">
                <div>
                  <p className="font-semibold text-navy-900">{b.property?.name}</p>
                  <p className="text-sm text-navy-500">Room {b.room?.room_number} · {b.booking_type} · from {formatDate(b.check_in_date)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-semibold text-navy-900">{formatCurrency(b.total_price)}</p>
                  <StatusBadge status={b.status} />
                </div>
              </Link>
            ))}
            <Link to="/dashboard/bookings" className="inline-flex items-center gap-1 text-sm font-semibold text-sky-soft-700 hover:underline">
              View all bookings <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      {inquiries.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-navy-900">Corporate training inquiries</h2>
          <div className="space-y-3">
            {inquiries.slice(0, 3).map((i) => (
              <Link key={i.id} to="/dashboard/corporate" className="card flex flex-wrap items-center justify-between gap-3 p-4 transition-shadow hover:shadow-card-hover">
                <div>
                  <p className="font-semibold text-navy-900">{i.venue?.public_label || 'Venue'} · {i.city}</p>
                  <p className="text-sm text-navy-500">{i.participants} participants · {formatDate(i.start_date)} to {formatDate(i.end_date)}</p>
                </div>
                <StatusBadge status={i.status} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
