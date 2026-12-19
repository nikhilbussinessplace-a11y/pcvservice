import { PublicLayout } from '../../components/layout/PublicLayout'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Lock, CalendarDays, TrendingUp, Building2 } from 'lucide-react'

const BENEFITS = [
  { icon: Lock, title: 'Your identity stays private', body: 'Corporate customers only ever see anonymous labels like "Venue A". Your hotel name, address and contacts are revealed exclusively after a booking is confirmed — enforced at the database level, not just hidden in the app.' },
  { icon: CalendarDays, title: 'Calendar-based availability', body: 'Block dates, mark reservations and update per-day pricing from a simple calendar built for venue operations.' },
  { icon: TrendingUp, title: 'Revenue visibility', body: 'Track upcoming reservations, completed bookings and booked revenue — with settlement handled through StayNest.' },
  { icon: Building2, title: 'Qualified corporate demand', body: 'Every inquiry arrives with company name, participant count and required dates, verified by our corporate desk before it reaches you.' },
]

export default function PartnerPage() {
  const { user, role } = useAuth()
  const target = user && role === 'hotel_partner' ? '/partner/dashboard' : '/register'

  return (
    <PublicLayout>
      <section className="bg-navy-800 py-16 text-white">
        <div className="container-app">
          <h1 className="text-3xl font-bold sm:text-4xl">Partner With Us</h1>
          <p className="mt-3 max-w-2xl text-navy-100">Put your training halls and conference rooms in front of verified corporate demand — without exposing your brand publicly.</p>
          <Link to={target} className="btn-primary mt-6">Become a venue partner</Link>
        </div>
      </section>

      <section className="container-app grid gap-6 py-14 sm:grid-cols-2">
        {BENEFITS.map((b) => (
          <div key={b.title} className="card p-6">
            <b.icon className="h-6 w-6 text-sky-soft-600" />
            <h2 className="mt-3 font-bold text-navy-900">{b.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{b.body}</p>
          </div>
        ))}
      </section>

      <section className="container-app pb-20">
        <div className="rounded-3xl bg-sky-soft-50 p-8 text-center">
          <h2 className="text-2xl font-bold text-navy-900">How a corporate booking flows</h2>
          <ol className="mx-auto mt-4 max-w-2xl list-decimal space-y-2 pl-5 text-left text-sm text-navy-600">
            <li>A company submits an inquiry for your anonymous venue listing.</li>
            <li>Our corporate desk checks your calendar and negotiates on your behalf.</li>
            <li>You receive the confirmed booking with the customer's company details.</li>
            <li>The customer's payment is collected by StayNest and settled to you.</li>
          </ol>
        </div>
      </section>
    </PublicLayout>
  )
}
