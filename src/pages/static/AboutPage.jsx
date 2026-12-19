import { PublicLayout } from '../../components/layout/PublicLayout'
import { Link } from 'react-router-dom'
import { ShieldCheck, Users, Sparkles, Building2, CalendarCheck, IndianRupee } from 'lucide-react'

export default function AboutPage() {
  return (
    <PublicLayout>
      <section className="bg-navy-800 py-16 text-white">
        <div className="container-app">
          <h1 className="text-3xl font-bold sm:text-4xl">About StayNest</h1>
          <p className="mt-3 max-w-2xl text-navy-100">One trusted marketplace for verified PGs, managed co-living and corporate training venues across India.</p>
        </div>
      </section>

      <section className="container-app grid gap-6 py-14 md:grid-cols-3">
        {[
          { icon: ShieldCheck, title: 'Verified listings', body: 'Every PG, co-living space and training venue is reviewed by our category specialists before it goes live.' },
          { icon: Users, title: 'Real communities', body: 'From student-friendly PGs to premium co-living, we match people to spaces where they genuinely thrive.' },
          { icon: Sparkles, title: 'Managed corporate bookings', body: 'Our corporate desk handles venue negotiation, quotations and confidentiality end-to-end.' },
        ].map((c) => (
          <div key={c.title} className="card p-6">
            <c.icon className="h-6 w-6 text-sky-soft-600" />
            <h2 className="mt-3 font-bold text-navy-900">{c.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{c.body}</p>
          </div>
        ))}
      </section>

      <section className="container-app pb-16">
        <div className="grid gap-6 rounded-3xl bg-sky-soft-50 p-8 sm:grid-cols-4">
          {[
            ['10,000+', 'Happy residents'], ['850+', 'Verified properties'], ['120+', 'Corporate venues'], ['4.7★', 'Average rating'],
          ].map(([v, l]) => (
            <div key={l} className="text-center">
              <p className="text-2xl font-bold text-navy-900">{v}</p>
              <p className="text-sm text-navy-500">{l}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-app pb-20 text-center">
        <h2 className="text-2xl font-bold text-navy-900">Ready to find your space?</h2>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/explore" className="btn-primary">Explore properties</Link>
          <Link to="/training-venues" className="btn-secondary">Corporate training venues</Link>
        </div>
      </section>
    </PublicLayout>
  )
}
