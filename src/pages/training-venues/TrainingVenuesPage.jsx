import { useState } from 'react'
import { fetchVenues, createInquiry } from '../../services/venues/venueService'
import { formatCurrency, todayISO, addDays, daysBetween } from '../../utils/format'
import { AmenityChip, EmptyState, SectionHeading } from '../../components/common/UI'
import { Skeleton } from '../../components/common/Skeleton'
import { useAuth } from '../../context/AuthContext'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, Users, CalendarDays, ShieldCheck, Lock, ArrowRight } from 'lucide-react'

const REQUIREMENT_OPTIONS = ['Projector', 'Wi-Fi', 'AC', 'Whiteboard', 'Sound System', 'Lunch', 'Tea / Coffee', 'Parking']
const SEATING = ['Classroom', 'Conference', 'U-Shape', 'Theatre']

const initialForm = {
  city: '',
  locality: '',
  participants: 20,
  start_date: addDays(todayISO(), 7),
  end_date: addDays(todayISO(), 8),
  company_name: '',
  contact_person: '',
  company_email: '',
  phone_number: '',
  seating: '',
  requirements: [],
}

export default function TrainingVenuesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [searched, setSearched] = useState(false)
  const [venues, setVenues] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [requestMsg, setRequestMsg] = useState(null)
  const [requesting, setRequesting] = useState(null)

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const days = Math.max(1, daysBetween(form.start_date, form.end_date) + (form.start_date === form.end_date ? 1 : 0))

  const searchVenues = (e) => {
    e?.preventDefault()
    if (!form.city || !form.company_name || !form.contact_person || !form.company_email || !form.phone_number) {
      setError('Please fill in city, company name, contact person, email and phone before searching.')
      setSearched(true)
      setVenues(null)
      return
    }
    setError('')
    setLoading(true)
    setSearched(true)
    setRequestMsg(null)
    fetchVenues({
      city: form.city,
      participants: form.participants,
      startDate: form.start_date,
      endDate: form.end_date,
      requirements: form.requirements,
    })
      .then(setVenues)
      .catch(() => setError('Could not load venues. Please try again.'))
      .finally(() => setLoading(false))
  }

  const requestBooking = async (venue) => {
    setRequesting(venue.id)
    setRequestMsg(null)
    try {
      if (!user) {
        navigate('/login', { state: { from: '/training-venues' } })
        return
      }
      await createInquiry({
        venue_id: venue.id,
        company_name: form.company_name,
        contact_person: form.contact_person,
        company_email: form.company_email,
        phone_number: form.phone_number,
        city: form.city,
        locality: form.locality,
        participants: Number(form.participants),
        start_date: form.start_date,
        end_date: form.end_date,
        requirements: form.requirements,
        notes: form.seating ? `Preferred seating: ${form.seating}` : '',
        status: 'new_inquiry',
      })
      setRequestMsg({
        ok: true,
        text: `Booking request for ${venue.public_label} submitted. Our corporate team will contact you at ${form.company_email} with availability and a quotation. The venue's identity stays confidential until your booking is confirmed.`,
      })
    } catch (err) {
      setRequestMsg({ ok: false, text: err.message || 'Could not submit the request. Please try again.' })
    } finally {
      setRequesting(null)
    }
  }

  return (
    <div className="container-app py-8">
      <div className="rounded-3xl bg-navy-900 p-8 text-white sm:p-10">
        <div className="flex items-center gap-2 text-sky-soft-300">
          <Lock className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-wide">Confidential managed booking</span>
        </div>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Corporate Training Venues</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy-100 sm:text-base">
          Tell us your training needs and we will match you with verified venues. For confidentiality, venues are shown as
          Venue A, Venue B, Venue C — real names and addresses are revealed only after your booking is confirmed.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[380px_1fr]">
        {/* Search form */}
        <form onSubmit={searchVenues} className="card space-y-4 self-start p-6 lg:sticky lg:top-20">
          <h2 className="text-base font-bold text-navy-900">Training requirements</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">City *</label>
              <input required value={form.city} onChange={(e) => set({ city: e.target.value })} className="input" placeholder="Mumbai" />
            </div>
            <div>
              <label className="label">Locality</label>
              <input value={form.locality} onChange={(e) => set({ locality: e.target.value })} className="input" placeholder="Optional" />
            </div>
          </div>

          <div>
            <label className="label">Number of participants *</label>
            <input type="number" min="1" required value={form.participants} onChange={(e) => set({ participants: e.target.value })} className="input" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Start date *</label>
              <input type="date" required min={todayISO()} value={form.start_date} onChange={(e) => set({ start_date: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">End date *</label>
              <input type="date" required min={form.start_date} value={form.end_date} onChange={(e) => set({ end_date: e.target.value })} className="input" />
            </div>
          </div>

          <div className="border-t border-navy-50 pt-4">
            <div>
              <label className="label">Company name *</label>
              <input required value={form.company_name} onChange={(e) => set({ company_name: e.target.value })} className="input" placeholder="Acme Technologies" />
            </div>
            <div className="mt-3">
              <label className="label">Contact person *</label>
              <input required value={form.contact_person} onChange={(e) => set({ contact_person: e.target.value })} className="input" placeholder="Full name" />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Company email *</label>
                <input type="email" required value={form.company_email} onChange={(e) => set({ company_email: e.target.value })} className="input" placeholder="name@company.com" />
              </div>
              <div>
                <label className="label">Phone *</label>
                <input required value={form.phone_number} onChange={(e) => set({ phone_number: e.target.value })} className="input" placeholder="+91 …" />
              </div>
            </div>
          </div>

          <div className="border-t border-navy-50 pt-4">
            <p className="label">Seating arrangement (optional)</p>
            <div className="flex flex-wrap gap-1.5">
              {SEATING.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set({ seating: form.seating === s ? '' : s })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    form.seating === s ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600 hover:border-navy-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Required facilities (optional)</p>
            <div className="flex flex-wrap gap-1.5">
              {REQUIREMENT_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => set({ requirements: form.requirements.includes(r) ? form.requirements.filter((x) => x !== r) : [...form.requirements, r] })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    form.requirements.includes(r) ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600 hover:border-navy-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
            Search Venues
          </button>
          {!user && <p className="text-center text-xs text-navy-500">You will need to log in to submit a booking request.</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>

        {/* Results */}
        <div>
          {!searched && (
            <div className="grid gap-6 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, t: 'Verified venues only', d: 'Every venue is inspected and verified by our team before it joins the network.' },
                { icon: Lock, t: 'Confidential by design', d: 'Hotel identity is hidden at the database level, not just in the interface.' },
                { icon: Users, t: 'Built for L&D teams', d: 'Capacity, seating and catering requirements handled in one request.' },
                { icon: CalendarDays, t: 'Managed end-to-end', d: 'From inquiry to quotation to confirmed booking — one point of contact.' },
              ].map((f) => (
                <div key={f.t} className="rounded-2xl border border-navy-100 bg-white p-6 shadow-card">
                  <f.icon className="h-6 w-6 text-sky-soft-600" />
                  <h3 className="mt-3 font-semibold text-navy-900">{f.t}</h3>
                  <p className="mt-1 text-sm text-navy-500">{f.d}</p>
                </div>
              ))}
            </div>
          )}

          {searched && loading && (
            <div className="grid gap-6 sm:grid-cols-2">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-72" />)}
            </div>
          )}

          {searched && !loading && venues?.length === 0 && (
            <EmptyState icon={Building2} title="No venues match this search" description="Try widening the date range, reducing participants, or removing some facility requirements." />
          )}

          {searched && !loading && venues?.length > 0 && (
            <div className="space-y-6">
              <p className="text-sm text-navy-500">
                {venues.length} venue{venues.length > 1 ? 's' : ''} available for {days} day{days > 1 ? 's' : ''} · {form.participants} participants
              </p>

              {requestMsg && (
                <div className={`rounded-xl px-4 py-3 text-sm ${requestMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                  {requestMsg.text}
                  {requestMsg.ok && <Link to="/dashboard/corporate" className="ml-1 font-semibold underline">Track it in your dashboard</Link>}
                </div>
              )}

              {venues.map((v) => {
                const est = v.per_day_price * days
                return (
                  <div key={v.id} className="group grid gap-0 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card transition-shadow hover:shadow-card-hover sm:grid-cols-[280px_1fr]">
                    <div className="relative">
                      {v.photos?.[0] ? (
                        <img src={v.photos[0]} alt={v.public_label} loading="lazy" className="h-48 w-full object-cover sm:h-full" />
                      ) : (
                        <div className="h-48 w-full bg-navy-100 sm:h-full" />
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-navy-900/90 px-3 py-1 text-xs font-bold text-white">{v.public_label}</span>
                    </div>
                    <div className="flex flex-col gap-3 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-bold text-navy-900">{v.public_label}</h3>
                          <p className="text-sm text-navy-500">{v.city}{v.locality ? ` · ${v.locality}` : ''} · Exact address shared after confirmation</p>
                        </div>
                        <p className="text-right">
                          <span className="text-xl font-bold text-navy-900">{formatCurrency(v.per_day_price)}</span>
                          <span className="block text-xs text-navy-500">per day · est. {formatCurrency(est)} total</span>
                        </p>
                      </div>

                      <p className="text-sm leading-relaxed text-navy-600">{v.description}</p>

                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <span className="badge bg-navy-50 text-navy-700"><Users className="h-3 w-3" /> Capacity {v.capacity}</span>
                        {v.seating_arrangements?.map((s) => <span key={s} className="badge bg-sky-50 text-sky-700">{s}</span>)}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {v.facilities?.slice(0, 6).map((f) => <AmenityChip key={f} name={f} />)}
                      </div>

                      <div className="mt-auto flex flex-wrap gap-2 pt-2">
                        <button onClick={() => requestBooking(v)} disabled={requesting === v.id} className="btn-primary !py-2">
                          {requesting === v.id ? 'Sending…' : 'Request Booking'} <ArrowRight className="h-4 w-4" />
                        </button>
                        <Link to={`/training-venues/${v.id}`} className="btn-secondary !py-2">View Details</Link>
                      </div>
                    </div>
                  </div>
                )
              })}

              <p className="text-xs text-navy-400">
                Venue labels (A, B, C) are assigned by our corporate team. Sample images are representative of the venue category.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
