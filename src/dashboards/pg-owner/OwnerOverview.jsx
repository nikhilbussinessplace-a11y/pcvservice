import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMyProperties, fetchPropertyBookings, fetchMyTenants, fetchRentRecords, respondToBooking } from '../../services/owner/ownerService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate, todayISO } from '../../utils/format'
import { Building2, BedDouble, Users, Wallet, AlertCircle, CalendarClock, IndianRupee, TrendingUp } from 'lucide-react'

export function OwnerOverview() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = () => {
    Promise.all([fetchMyProperties(), fetchPropertyBookings(), fetchMyTenants(), fetchRentRecords()])
      .then(([props, bookings, tenants, rents]) => setData({ props, bookings, tenants, rents }))
      .catch(() => setError('Could not load dashboard data.'))
  }
  useEffect(() => { load() }, [])

  if (error) return <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-navy-500">Loading overview…</p>

  const { props, bookings, tenants, rents } = data
  const activeProps = props.filter((p) => p.approval_status === 'approved')
  const totalRooms = props.reduce((s, p) => s + (p.rooms?.length || 0), 0)
  const totalBeds = props.reduce((s, p) => s + (p.total_beds || 0), 0)
  const availBeds = props.reduce((s, p) => s + (p.available_beds || 0), 0)
  const occupiedBeds = totalBeds - availBeds
  const pendingBookings = bookings.filter((b) => b.status === 'pending')
  const activeTenants = tenants.filter((t) => t.status === 'active')
  const monthRevenue = rents.filter((r) => r.status === 'paid' && r.paid_date?.startsWith(todayISO().slice(0, 7))).reduce((s, r) => s + r.amount, 0)
  const pendingRent = rents.filter((r) => r.status !== 'paid').reduce((s, r) => s + r.amount, 0)
  const upcomingCheckouts = activeTenants.filter((t) => t.next_due_date && t.next_due_date <= new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10))
  const occupancyPct = totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0

  const stats = [
    { label: 'Properties', value: props.length, sub: `${activeProps.length} approved`, icon: Building2 },
    { label: 'Rooms / Beds', value: `${totalRooms} / ${totalBeds}`, sub: `${availBeds} beds available`, icon: BedDouble },
    { label: 'Occupancy', value: `${occupancyPct}%`, sub: `${occupiedBeds} of ${totalBeds} beds occupied`, icon: Users },
    { label: 'Pending bookings', value: pendingBookings.length, sub: 'awaiting your action', icon: CalendarClock },
    { label: 'Revenue this month', value: formatCurrency(monthRevenue), sub: 'collected rent', icon: IndianRupee },
    { label: 'Pending rent', value: formatCurrency(pendingRent), sub: 'due from tenants', icon: AlertCircle },
    { label: 'Active tenants', value: activeTenants.length, sub: `${upcomingCheckouts.length} due in 30 days`, icon: TrendingUp },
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
            <p className="text-xs text-navy-400">{s.sub}</p>
          </div>
        ))}
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-900">Pending booking requests</h2>
          <Link to="/owner/bookings" className="text-sm font-semibold text-sky-soft-700 hover:underline">View all</Link>
        </div>
        {pendingBookings.length === 0 ? (
          <EmptyState icon={CalendarClock} title="No pending requests" description="New booking requests from customers will appear here." />
        ) : (
          <div className="space-y-3">
            {pendingBookings.slice(0, 5).map((b) => (
              <div key={b.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold text-navy-900">{b.customer?.full_name || 'Customer'} → {b.property?.name}</p>
                  <p className="text-sm text-navy-500">Room {b.room?.room_number} · {b.booking_type} · from {formatDate(b.check_in_date)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => respondToBooking(b.id, 'approved', 'Approved via dashboard').then(load)} className="btn-primary !py-2 !text-xs">Approve</button>
                  <button onClick={() => respondToBooking(b.id, 'rejected', 'Declined via dashboard').then(load)} className="btn-danger !py-2 !text-xs">Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-900">Rent due soon</h2>
          <Link to="/owner/rent" className="text-sm font-semibold text-sky-soft-700 hover:underline">Rent tracking</Link>
        </div>
        {upcomingCheckouts.length === 0 ? (
          <p className="text-sm text-navy-500">No rent due in the next 30 days.</p>
        ) : (
          <div className="space-y-2">
            {upcomingCheckouts.map((t) => (
              <div key={t.id} className="card flex items-center justify-between p-4">
                <p className="text-sm"><span className="font-semibold text-navy-900">{t.full_name}</span> · {t.property?.name}</p>
                <p className="text-sm text-navy-600">Due {formatDate(t.next_due_date)} · {formatCurrency(t.monthly_rent)}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
