import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchVenueById, createInquiry } from '../../services/venues/venueService'
import { formatCurrency, todayISO, addDays, daysBetween } from '../../utils/format'
import { AmenityChip, EmptyState } from '../../components/common/UI'
import { Skeleton } from '../../components/common/Skeleton'
import { useAuth } from '../../context/AuthContext'
import { ChevronLeft, Users, Lock, CalendarCheck, ShieldCheck } from 'lucide-react'

export default function VenueDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [venue, setVenue] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeImage, setActiveImage] = useState(0)
  const [form, setForm] = useState({
    company_name: '', contact_person: '', company_email: '', phone_number: '',
    participants: 20, start_date: addDays(todayISO(), 7), end_date: addDays(todayISO(), 8),
  })
  const [submitting, setSubmitting] = useState(false)
  const [msg, setMsg] = useState(null)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    fetchVenueById(id).then(setVenue).catch(() => setVenue(null)).finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="container-app py-10"><Skeleton className="h-96" /></div>
  if (!venue) {
    return (
      <div className="container-app py-16">
        <EmptyState title="Venue not found" description="This venue may no longer be available." />
      </div>
    )
  }

  const days = Math.max(1, daysBetween(form.start_date, form.end_date) + (form.start_date === form.end_date ? 1 : 0))
  const estimated = venue.per_day_price * days

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const submit = async (e) => {
    e.preventDefault()
    setMsg(null)
    if (!user) {
      setMsg({ ok: false, text: 'Please log in with a customer account to request a booking.' })
      return
    }
    setSubmitting(true)
    try {
      await createInquiry({
        venue_id: venue.id,
        company_name: form.company_name,
        contact_person: form.contact_person,
        company_email: form.company_email,
        phone_number: form.phone_number,
        city: venue.city,
        participants: Number(form.participants),
        start_date: form.start_date,
        end_date: form.end_date,
        requirements: venue.facilities || [],
        notes: `Direct request from ${venue.public_label} details page.`,
        status: 'new_inquiry',
      })
      setMsg({ ok: true, text: `Request submitted for ${venue.public_label}. Our corporate team will contact you shortly.` })
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Could not submit the request.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container-app py-8">
      <Link to="/training-venues" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-navy-500 hover:text-navy-900">
        <ChevronLeft className="h-4 w-4" /> Back to venue search
      </Link>

      <div className="grid gap-3 lg:grid-cols-2">
        {(venue.photos || []).slice(0, 2).map((p, i) => (
          <button key={i} onClick={() => setActiveImage(i)} className={`overflow-hidden rounded-2xl ${activeImage === i ? 'ring-2 ring-sky-soft-400' : ''}`}>
            <img src={p} alt={venue.public_label} className="h-64 w-full object-cover sm:h-80" />
          </button>
        ))}
        {venue.photos?.length > 2 && venue.photos.slice(2, 4).map((p, i) => (
          <button key={i + 2} onClick={() => setActiveImage(i + 2)} className={`overflow-hidden rounded-2xl ${activeImage === i + 2 ? 'ring-2 ring-sky-soft-400' : ''}`}>
            <img src={p} alt={venue.public_label} className="h-64 w-full object-cover sm:h-80" />
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <div>
            <span className="badge bg-navy-900 text-white">{venue.public_label}</span>
            <h1 className="mt-3 text-2xl font-bold text-navy-900 sm:text-3xl">{venue.public_label} — Training Venue</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-navy-500">
              {venue.city}{venue.locality ? ` · ${venue.locality}` : ''} · <span className="inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5" /> Exact address revealed after confirmation</span>
            </p>
            <p className="mt-4 leading-relaxed text-navy-600">{venue.description}</p>
          </div>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <Users className="h-5 w-5 text-sky-soft-600" />
              <h3 className="mt-2 font-semibold text-navy-900">Capacity</h3>
              <p className="text-sm text-navy-500">Up to {venue.capacity} participants</p>
            </div>
            <div className="card p-5">
              <ShieldCheck className="h-5 w-5 text-sky-soft-600" />
              <h3 className="mt-2 font-semibold text-navy-900">Cancellation</h3>
              <p className="text-sm text-navy-500">{venue.cancellation_policy || 'Managed case-by-case by our corporate desk.'}</p>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-900">Seating arrangements</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {venue.seating_arrangements?.length
                ? venue.seating_arrangements.map((s) => <span key={s} className="badge bg-sky-50 text-sky-700">{s}</span>)
                : <p className="text-sm text-navy-500">Flexible — discussed during inquiry.</p>}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-900">Facilities</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {venue.facilities?.map((f) => <AmenityChip key={f} name={f} />)}
            </div>
          </section>

          <div className="rounded-2xl border border-sky-soft-100 bg-sky-soft-50 p-6">
            <h3 className="font-semibold text-navy-900">How booking works</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-navy-600">
              <li>Submit a booking request with your company details.</li>
              <li>Our corporate desk verifies availability with the venue.</li>
              <li>You receive a formal quotation.</li>
              <li>After you accept and pay, the booking is confirmed.</li>
              <li>Only then is the venue's real name, address and contact revealed.</li>
            </ol>
          </div>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="card p-6">
            <p className="text-2xl font-bold text-navy-900">{formatCurrency(venue.per_day_price)}<span className="text-sm font-medium text-navy-500">/day</span></p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="label">Start date</label>
                <input type="date" min={todayISO()} value={form.start_date} onChange={(e) => set({ start_date: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">End date</label>
                <input type="date" min={form.start_date} value={form.end_date} onChange={(e) => set({ end_date: e.target.value })} className="input" />
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-navy-50 px-4 py-3 text-sm text-navy-700">
              <p className="flex justify-between"><span>{venue.per_day_price ? formatCurrency(venue.per_day_price) : '—'} × {days} day(s)</span><span>{formatCurrency(estimated)}</span></p>
              <p className="mt-1 text-xs text-navy-500">Final quotation prepared by our corporate desk may include catering and services.</p>
            </div>

            {!showForm ? (
              <button onClick={() => setShowForm(true)} className="btn-primary mt-4 w-full !py-3">
                <CalendarCheck className="h-4 w-4" /> Request Booking
              </button>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <div>
                  <label className="label">Company name *</label>
                  <input required value={form.company_name} onChange={(e) => set({ company_name: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Contact person *</label>
                  <input required value={form.contact_person} onChange={(e) => set({ contact_person: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Company email *</label>
                  <input type="email" required value={form.company_email} onChange={(e) => set({ company_email: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Phone *</label>
                  <input required value={form.phone_number} onChange={(e) => set({ phone_number: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Participants *</label>
                  <input type="number" min="1" required value={form.participants} onChange={(e) => set({ participants: e.target.value })} className="input" />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  {submitting ? 'Sending…' : 'Submit Request'}
                </button>
              </form>
            )}

            {msg && <p className={`mt-3 rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
          </div>
        </aside>
      </div>
    </div>
  )
}
