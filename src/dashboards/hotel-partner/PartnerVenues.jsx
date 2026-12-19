import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchPartnerVenues, upsertVenue, uploadVenueImage } from '../../services/owner/ownerService'
import { fetchVenueAvailability, setVenueDayStatus } from '../../services/venues/venueService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency } from '../../utils/format'
import { Plus, Building2, Upload, Pencil, X, Lock } from 'lucide-react'

const FACILITIES = ['Projector', 'Wi-Fi', 'AC', 'Whiteboard', 'Sound System', 'Lunch', 'Tea / Coffee', 'Parking']
const SEATING = ['Classroom', 'Conference', 'U-Shape', 'Theatre']

const EMPTY = {
  id: null, public_label: '', venue_name: '', exact_address: '', city: '', locality: '',
  description: '', capacity: 20, seating_arrangements: [], facilities: [],
  per_day_price: 0, cancellation_policy: '', photos: [],
  additional_services: { lunch: 0, sound_system: 0 },
}

export function PartnerVenues() {
  const [venues, setVenues] = useState(null)
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState(null)

  const load = () => fetchPartnerVenues().then(setVenues).catch(() => setMsg({ ok: false, text: 'Could not load venues.' }))
  useEffect(() => { load() }, [])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const save = async (e) => {
    e.preventDefault()
    setMsg(null)
    try {
      await upsertVenue(form)
      setForm(null)
      load()
      setMsg({ ok: true, text: 'Venue saved. It will be publicly visible once our team verifies it.' })
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    }
  }

  const upload = async (venueId, files) => {
    try {
      const { supabase } = await import('../../services/supabase/client')
      const urls = []
      for (const file of files) {
        urls.push(await uploadVenueImage(file, venueId))
      }
      const venue = venues.find((v) => v.id === venueId)
      await upsertVenue({ id: venueId, photos: [...(venue?.photos || []), ...urls] })
      load()
      setMsg({ ok: true, text: 'Photos uploaded.' })
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Upload failed.' })
    }
  }

  if (venues === null) return <p className="text-sm text-navy-500">Loading venues…</p>

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-navy-900">Your Training Venues</h2>
        <button onClick={() => setForm({ ...EMPTY })} className="btn-primary !py-2"><Plus className="h-4 w-4" /> Add Venue</button>
      </div>

      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      {form && (
        <form onSubmit={save} className="card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy-900">{form.id ? 'Edit venue' : 'New venue'}</h3>
            <button type="button" onClick={() => setForm(null)} className="rounded p-1 hover:bg-navy-50"><X className="h-4 w-4" /></button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">City *</label>
              <input required value={form.city} onChange={(e) => set({ city: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Locality</label>
              <input value={form.locality || ''} onChange={(e) => set({ locality: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Exact address (PRIVATE — customers never see this)</label>
              <input value={form.exact_address || ''} onChange={(e) => set({ exact_address: e.target.value })} className="input" placeholder="Full street address" />
            </div>
            <div>
              <label className="label">Venue name (PRIVATE — revealed only after confirmation)</label>
              <input value={form.venue_name || ''} onChange={(e) => set({ venue_name: e.target.value })} className="input" placeholder="e.g. Grand Meridian — Hall 1" />
            </div>
            <div>
              <label className="label">Seating capacity *</label>
              <input type="number" min="1" required value={form.capacity} onChange={(e) => set({ capacity: Number(e.target.value) })} className="input" />
            </div>
            <div>
              <label className="label">Per-day price (₹) *</label>
              <input type="number" min="0" required value={form.per_day_price} onChange={(e) => set({ per_day_price: Number(e.target.value) })} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Description</label>
            <textarea rows={3} value={form.description || ''} onChange={(e) => set({ description: e.target.value })} className="input" placeholder="Public description — avoid naming the hotel here." />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="label">Seating arrangements</p>
              <div className="flex flex-wrap gap-1.5">
                {SEATING.map((s) => (
                  <button key={s} type="button" onClick={() => set({ seating_arrangements: form.seating_arrangements.includes(s) ? form.seating_arrangements.filter((x) => x !== s) : [...form.seating_arrangements, s] })}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium ${form.seating_arrangements.includes(s) ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600'}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="label">Facilities</p>
              <div className="flex flex-wrap gap-1.5">
                {FACILITIES.map((s) => (
                  <button key={s} type="button" onClick={() => set({ facilities: form.facilities.includes(s) ? form.facilities.filter((x) => x !== s) : [...form.facilities, s] })}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium ${form.facilities.includes(s) ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600'}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Lunch per person (₹)</label>
              <input type="number" min="0" value={form.additional_services.lunch || ''} onChange={(e) => set({ additional_services: { ...form.additional_services, lunch: Number(e.target.value) || 0 } })} className="input" />
            </div>
            <div>
              <label className="label">Sound system (₹/day)</label>
              <input type="number" min="0" value={form.additional_services.sound_system || ''} onChange={(e) => set({ additional_services: { ...form.additional_services, sound_system: Number(e.target.value) || 0 } })} className="input" />
            </div>
            <div>
              <label className="label">Cancellation policy</label>
              <input value={form.cancellation_policy || ''} onChange={(e) => set({ cancellation_policy: e.target.value })} className="input" placeholder="e.g. Free up to 7 days before" />
            </div>
          </div>

          <p className="flex items-center gap-1.5 rounded-xl bg-navy-50 px-3 py-2.5 text-xs text-navy-600">
            <Lock className="h-3.5 w-3.5" />
            The public listing will show only "Venue" until our corporate team assigns an anonymous label (Venue A/B/C) after verification.
          </p>

          <button type="submit" className="btn-primary">Save Venue</button>
        </form>
      )}

      {venues.length === 0 ? (
        <EmptyState icon={Building2} title="No venues yet" description="Add your first training venue to start receiving corporate inquiries." action={<button onClick={() => setForm({ ...EMPTY })} className="btn-primary">Add Venue</button>} />
      ) : (
        <div className="space-y-4">
          {venues.map((v) => (
            <div key={v.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy-900">{v.venue_name || 'Unnamed venue'} <span className="text-sm font-normal text-navy-400">(private)</span></p>
                    <StatusBadge status={v.verification_status} />
                    {v.public_label && v.public_label !== 'Venue' && <span className="badge bg-navy-900 text-white">{v.public_label}</span>}
                  </div>
                  <p className="text-sm text-navy-500">{v.city} · capacity {v.capacity} · {formatCurrency(v.per_day_price)}/day</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="btn-secondary !py-2 !text-xs cursor-pointer">
                    <Upload className="h-3.5 w-3.5" /> Photos
                    <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(v.id, Array.from(e.target.files || []))} />
                  </label>
                  <button onClick={() => setForm({ ...EMPTY, ...v })} className="btn-secondary !py-2 !text-xs"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  {v.verification_status === 'pending' && (
                    <span className="badge bg-amber-50 text-amber-700">Awaiting admin verification</span>
                  )}
                  <Link to="/partner/availability" className="btn-secondary !py-2 !text-xs">Availability</Link>
                </div>
              </div>
              {v.photos?.length > 0 && (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {v.photos.map((u, i) => <img key={i} src={u} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" />)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
