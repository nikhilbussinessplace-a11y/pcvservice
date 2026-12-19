import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchFeatured, fetchCities } from '../../services/properties/propertyService'
import PropertyCard from '../../components/cards/PropertyCard'
import { SectionHeading, StarRating, EmptyState } from '../../components/common/UI'
import { Skeleton } from '../../components/common/Skeleton'
import {
  BedDouble, Users, Building2, Presentation, ShieldCheck, Wallet, Headset, BadgeCheck,
  MapPin, ArrowRight, Search, CalendarCheck, KeyRound, Landmark, Handshake, TrendingUp, Quote,
} from 'lucide-react'

const CATEGORIES = [
  {
    to: '/mens-pg',
    title: "Men's PG",
    description: 'Verified paying guest accommodations for men — furnished rooms, meals and housekeeping sorted.',
    image: 'https://images.pexels.com/photos/5137980/pexels-photo-5137980.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    icon: BedDouble,
  },
  {
    to: '/womens-pg',
    title: "Women's PG",
    description: 'Safe, secure women\'s PGs with 24/7 security, biometric entry and supportive communities.',
    image: 'https://images.pexels.com/photos/4907197/pexels-photo-4907197.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    icon: ShieldCheck,
  },
  {
    to: '/coliving',
    title: 'Co-Living',
    description: 'Flexible daily, weekly or monthly stays in fully managed shared homes built for professionals.',
    image: 'https://images.pexels.com/photos/7651627/pexels-photo-7651627.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    icon: Users,
  },
  {
    to: '/training-venues',
    title: 'Corporate Training Venues',
    description: 'Confidential, fully-equipped training venues booked through our managed corporate desk.',
    image: 'https://images.pexels.com/photos/9300726/pexels-photo-9300726.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    icon: Presentation,
  },
]

const WHY_US = [
  { icon: BadgeCheck, title: 'Verified Listings', text: 'Every property and venue is reviewed by our team before it goes live.' },
  { icon: Wallet, title: 'Transparent Pricing', text: 'What you see is what you pay — rent, deposits and inclusions spelled out.' },
  { icon: ShieldCheck, title: 'Secure Bookings', text: 'Bookings are tracked end-to-end with owner approval and status updates.' },
  { icon: Headset, title: 'Human Support', text: 'A real support desk for tenants, owners and corporate clients.' },
]

const HOW_IT_WORKS = [
  { icon: Search, title: 'Search & Compare', text: 'Filter by location, budget, sharing type and amenities across all categories.' },
  { icon: CalendarCheck, title: 'Request a Booking', text: 'Pick your room and dates, and send a booking request in a couple of clicks.' },
  { icon: BadgeCheck, title: 'Get Approval', text: 'The owner (or our corporate desk) reviews and confirms your request.' },
  { icon: KeyRound, title: 'Move In', text: 'Complete your agreement and check in — all tracked in your dashboard.' },
]

const TESTIMONIALS = [
  { name: 'Aarav S.', role: 'Software Engineer, Bengaluru', text: 'Found a men\'s PG in Koramangala over a weekend. The photos, rent and food details were exactly what I got.', rating: 5 },
  { name: 'Divya R.', role: 'Analyst, Mumbai', text: 'The women\'s PG I booked had real reviews and honest pictures. Move-in was smooth and the deposit terms were clear.', rating: 5 },
  { name: 'Rohit K.', role: 'L&D Manager, Infotech', text: 'We booked a 30-person training venue through the corporate desk. Everything was handled professionally and confidentially.', rating: 4 },
]

export default function HomePage() {
  const [featuredPg, setFeaturedPg] = useState(null)
  const [featuredCo, setFeaturedCo] = useState(null)
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([fetchFeatured({ limit: 4 }), fetchFeatured({ category: 'coliving', limit: 3 }), fetchCities()])
      .then(([pg, co, cts]) => {
        if (!active) return
        setFeaturedPg(pg)
        setFeaturedCo(co)
        setCities(cts)
      })
      .catch(() => {})
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  return (
    <div>
      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden border-b border-navy-100 bg-white">
        <div className="container-app grid gap-10 py-14 lg:grid-cols-2 lg:items-center lg:py-20">
          <div>
            <span className="badge bg-sky-soft-50 text-sky-soft-700">Stays &amp; Training Venues, one platform</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-5xl lg:text-[3.4rem]">
              Find Your Space.<br />Book Your Experience.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-navy-500 sm:text-lg">
              Discover comfortable stays and professional training venues, all in one place.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/explore" className="btn-primary !px-6 !py-3">
                Explore Properties <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/training-venues" className="btn-secondary !px-6 !py-3">
                Corporate Training Venues
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-navy-500">
              <span className="inline-flex items-center gap-2"><BadgeCheck className="h-4.5 w-4.5 text-emerald-600" style={{ width: 18, height: 18 }} /> Verified listings</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4.5 w-4.5 text-emerald-600" style={{ width: 18, height: 18 }} /> Secure approvals</span>
              <span className="inline-flex items-center gap-2"><Headset className="h-4.5 w-4.5 text-emerald-600" style={{ width: 18, height: 18 }} /> Dedicated support</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {CATEGORIES.map((c) => (
              <Link
                key={c.title}
                to={c.to}
                className="group relative overflow-hidden rounded-2xl shadow-card transition-shadow hover:shadow-card-hover"
              >
                <img src={c.image} alt={c.title} loading="lazy" className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:h-56" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <c.icon className="mb-1.5 h-5 w-5 text-white/90" />
                  <h3 className="text-base font-bold text-white">{c.title}</h3>
                  <p className="mt-1 hidden text-xs leading-snug text-white/80 sm:block">{c.description}</p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-white">
                    Explore <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============ POPULAR LOCATIONS ============ */}
      <section className="container-app py-14">
        <SectionHeading
          title="Popular Locations"
          subtitle="Explore stays across India's biggest rental and business hubs."
        />
        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {cities.map((c) => (
              <Link
                key={c.city}
                to={`/explore?city=${encodeURIComponent(c.city)}`}
                className="group flex items-center justify-between rounded-2xl border border-navy-100 bg-white px-4 py-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
              >
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-navy-900"><MapPin className="h-4 w-4 text-sky-soft-600" /> {c.city}</p>
                  <p className="mt-0.5 text-xs text-navy-500">{c.count} listing{c.count > 1 ? 's' : ''}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-navy-300 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-soft-600" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ============ FEATURED PGs ============ */}
      <section className="bg-white py-14">
        <div className="container-app">
          <SectionHeading
            title="Featured PGs"
            subtitle="Top-rated men's and women's paying guest accommodations."
            action={<Link to="/explore" className="btn-secondary !py-2">View all <ArrowRight className="h-4 w-4" /></Link>}
          />
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-80" />)}
            </div>
          ) : featuredPg?.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredPg.map((p) => <PropertyCard key={p.id} property={p} />)}
            </div>
          ) : (
            <EmptyState icon={Building2} title="No featured PGs yet" description="Approved PG listings will appear here as owners publish them." />
          )}
        </div>
      </section>

      {/* ============ FEATURED CO-LIVING ============ */}
      <section className="container-app py-14">
        <SectionHeading
          title="Featured Co-Living Spaces"
          subtitle="Flexible stays with daily, weekly and monthly plans."
          action={<Link to="/coliving" className="btn-secondary !py-2">View all <ArrowRight className="h-4 w-4" /></Link>}
        />
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-80" />)}
          </div>
        ) : featuredCo?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCo.map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        ) : (
          <EmptyState icon={Users} title="No co-living spaces yet" description="Approved co-living listings will appear here." />
        )}
      </section>

      {/* ============ WHY CHOOSE US ============ */}
      <section className="bg-white py-14">
        <div className="container-app">
          <SectionHeading title="Why Choose Us?" subtitle="Built for tenants, owners and corporate teams alike." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_US.map((w) => (
              <div key={w.title} className="rounded-2xl border border-navy-100 bg-slate-50 p-6 transition-colors hover:bg-navy-50">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-800 text-white">
                  <w.icon style={{ width: 20, height: 20 }} />
                </span>
                <h3 className="mt-4 text-base font-semibold text-navy-900">{w.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-500">{w.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="container-app py-14">
        <SectionHeading title="How It Works" subtitle="From search to move-in in four simple steps." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((s, i) => (
            <div key={s.title} className="relative rounded-2xl border border-navy-100 bg-white p-6 shadow-card">
              <span className="absolute -top-3 left-6 flex h-7 w-7 items-center justify-center rounded-full bg-sky-soft-600 text-xs font-bold text-white">{i + 1}</span>
              <s.icon style={{ width: 24, height: 24 }} className="text-sky-soft-600" />
              <h3 className="mt-3 text-base font-semibold text-navy-900">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-navy-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ PARTNER CTA ============ */}
      <section className="container-app py-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-navy-900 p-8 text-white sm:p-10">
            <Handshake className="h-8 w-8 text-sky-soft-300" />
            <h3 className="mt-4 text-2xl font-bold">Become a Property Partner</h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-navy-100">
              List your PG or co-living space, manage rooms, beds, tenants and rent from one dashboard. We bring you verified tenants.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/list-property" className="btn-soft">List Your Property</Link>
              <Link to="/register?role=pg_owner" className="btn-secondary !border-navy-700 !bg-transparent !text-white hover:!bg-navy-800">Create Owner Account</Link>
            </div>
          </div>
          <div className="rounded-3xl border border-navy-100 bg-white p-8 shadow-card sm:p-10">
            <Landmark className="h-8 w-8 text-sky-soft-600" />
            <h3 className="mt-4 text-2xl font-bold text-navy-900">Corporate Training Solutions</h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-navy-500">
              Fully managed venue booking for L&amp;D teams. Anonymous shortlists, transparent quotations and confirmed bookings — with venue details revealed only after confirmation.
            </p>
            <div className="mt-6">
              <Link to="/training-venues" className="btn-primary">Explore Training Venues</Link>
            </div>
            <div className="mt-6 flex items-center gap-6 text-sm text-navy-500">
              <span className="inline-flex items-center gap-2"><TrendingUp className="h-4 w-4 text-emerald-600" /> 120+ trainings hosted</span>
              <span className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-emerald-600" /> Verified venues</span>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TESTIMONIALS ============ */}
      <section className="container-app py-14">
        <SectionHeading title="What Our Customers Say" subtitle="Real feedback from tenants and corporate clients." />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="flex flex-col rounded-2xl border border-navy-100 bg-white p-6 shadow-card">
              <Quote className="h-6 w-6 text-navy-200" />
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-navy-600">{t.text}</blockquote>
              <figcaption className="mt-4 flex items-center justify-between border-t border-navy-50 pt-4">
                <div>
                  <p className="text-sm font-semibold text-navy-900">{t.name}</p>
                  <p className="text-xs text-navy-500">{t.role}</p>
                </div>
                <StarRating rating={t.rating} />
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  )
}
