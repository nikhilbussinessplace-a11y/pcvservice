import { PublicLayout } from '../../components/layout/PublicLayout'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Building2, BedDouble, IndianRupee, LineChart } from 'lucide-react'

const STEPS = [
  { icon: Building2, title: '1. Create your owner account', body: 'Sign up as a PG or Co-Living owner and tell us about your business.' },
  { icon: BedDouble, title: '2. Add properties, rooms and beds', body: 'List each property with photos, amenities, room types, sharing and pricing.' },
  { icon: LineChart, title: '3. Submit for approval', body: 'Our category admin verifies your listing, then it goes live on the marketplace.' },
  { icon: IndianRupee, title: '4. Manage tenants and rent', body: 'Approve bookings, track tenants, record rent payments and view income reports — all in one dashboard.' },
]

export default function ListPropertyPage() {
  const { user, role } = useAuth()
  const target = user && ['pg_owner', 'coliving_owner'].includes(role) ? '/owner/dashboard' : '/register'

  return (
    <PublicLayout>
      <section className="bg-navy-800 py-16 text-white">
        <div className="container-app">
          <h1 className="text-3xl font-bold sm:text-4xl">List Your Property</h1>
          <p className="mt-3 max-w-2xl text-navy-100">Fill empty beds with verified tenants — and let StayNest handle discovery, bookings and rent tracking for you.</p>
          <Link to={target} className="btn-primary mt-6">Get started free</Link>
        </div>
      </section>

      <section className="container-app grid gap-6 py-14 sm:grid-cols-2">
        {STEPS.map((s) => (
          <div key={s.title} className="card p-6">
            <s.icon className="h-6 w-6 text-sky-soft-600" />
            <h2 className="mt-3 font-bold text-navy-900">{s.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{s.body}</p>
          </div>
        ))}
      </section>

      <section className="container-app pb-20">
        <div className="rounded-3xl bg-sky-soft-50 p-8 text-center">
          <h2 className="text-2xl font-bold text-navy-900">Why owners choose StayNest</h2>
          <div className="mt-6 grid gap-6 text-sm sm:grid-cols-3">
            <div><p className="font-semibold text-navy-900">Zero listing fees</p><p className="mt-1 text-navy-600">Free to list. We only earn when you do, through a small commission on confirmed bookings.</p></div>
            <div><p className="font-semibold text-navy-900">Serious tenants</p><p className="mt-1 text-navy-600">Every booking request comes from a registered customer with verified contact details.</p></div>
            <div><p className="font-semibold text-navy-900">Full control</p><p className="mt-1 text-navy-600">You approve or reject every request and manage your own pricing and availability.</p></div>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}
