import { useEffect, useState } from 'react'
import { fetchPartnerVenues } from '../../services/owner/ownerService'
import { fetchVenueAvailability } from '../../services/venues/venueService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, todayISO } from '../../utils/format'
import { Building2, TrendingUp, CalendarCheck, Wallet } from 'lucide-react'

export function PartnerRevenue() {
  const [venues, setVenues] = useState(null)
  const [availability, setAvailability] = useState([])

  useEffect(() => {
    fetchPartnerVenues().then(async (v) => {
      setVenues(v)
      const all = await Promise.all(v.map((venue) => fetchVenueAvailability(venue.id)))
      setAvailability(all.flat())
    }).catch(() => {})
  }, [])

  if (venues === null) return <p className="text-sm text-navy-500">Loading revenue data…</p>
  if (venues.length === 0) return <EmptyState icon={Building2} title="No venues yet" description="Revenue tracking appears once your venues are listed." />

  const reserved = availability.filter((a) => a.status === 'reserved')
  const upcoming = reserved.filter((a) => a.date >= todayISO())
  const past = reserved.filter((a) => a.date < todayISO())
  const venueById = Object.fromEntries(venues.map((v) => [v.id, v]))
  const revenue = reserved.reduce((s, a) => s + (a.price_override || venueById[a.venue_id]?.per_day_price || 0), 0)
  const upcomingRevenue = upcoming.reduce((s, a) => s + (a.price_override || venueById[a.venue_id]?.per_day_price || 0), 0)

  const stats = [
    { label: 'Total reserved days', value: reserved.length, icon: CalendarCheck },
    { label: 'Upcoming bookings', value: upcoming.length, icon: Building2 },
    { label: 'Completed bookings', value: past.length, icon: TrendingUp },
    { label: 'Booked revenue (to date)', value: formatCurrency(revenue), icon: Wallet },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-navy-500">{s.label}</p>
              <s.icon className="h-5 w-5 text-navy-300" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-900">{s.value}</p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold text-navy-900">Upcoming bookings</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-navy-500">No upcoming reservations.</p>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Day price</th>
                  <th className="px-4 py-3">Payment status</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((a) => (
                  <tr key={a.id} className="border-b border-navy-50">
                    <td className="px-4 py-3 text-navy-900">{a.date}</td>
                    <td className="px-4 py-3 text-navy-600">{venueById[a.venue_id]?.public_label} · {venueById[a.venue_id]?.venue_name}</td>
                    <td className="px-4 py-3 font-medium text-navy-900">{formatCurrency(a.price_override || venueById[a.venue_id]?.per_day_price)}</td>
                    <td className="px-4 py-3"><StatusBadge status="payment_pending" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-navy-400">
          Payment status reflects the corporate desk's records — settlements happen through StayNest, not directly with customers.
        </p>
      </section>
    </div>
  )
}
