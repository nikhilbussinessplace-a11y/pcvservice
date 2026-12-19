import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMyProperties, upsertProperty, deleteProperty, submitForApproval, uploadPropertyImage } from '../../services/owner/ownerService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency } from '../../utils/format'
import { Plus, Pencil, Trash2, Upload, Send, Building2, X } from 'lucide-react'

const AMENITY_OPTIONS = ['Wi-Fi', 'AC', 'Laundry', 'Parking', 'Furnished', 'Food Included', 'Power Backup', 'CCTV Security', 'Housekeeping', 'Lift', 'Reception']

const EMPTY_FORM = {
  id: null, name: '', category: 'mens_pg', city: '', area: '', locality: '', pincode: '',
  description: '', rules: '', amenities: [], food_included: false, target_audience: 'both',
  full_address: '', min_price: 0,
}

export function OwnerProperties() {
  const [properties, setProperties] = useState(null)
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  const [uploadingFor, setUploadingFor] = useState(null)

  const load = () => fetchMyProperties().then(setProperties).catch(() => setMsg({ ok: false, text: 'Could not load properties.' }))
  useEffect(() => { load() }, [])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      await upsertProperty(form)
      setForm(null)
      load()
      setMsg({ ok: true, text: 'Property saved. Submit it for admin approval to make it public.' })
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const submit = async (id) => {
    await submitForApproval(id)
    load()
    setMsg({ ok: true, text: 'Sent for admin approval.' })
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this property and all its rooms?')) return
    await deleteProperty(id)
    load()
  }

  const addImages = async (propertyId, files) => {
    setUploadingFor(propertyId)
    try {
      const { supabase } = await import('../../services/supabase/client')
      for (const file of files) {
        const url = await uploadPropertyImage(file, propertyId)
        await supabase.from('property_images').insert({ property_id: propertyId, url })
      }
      load()
      setMsg({ ok: true, text: 'Photos uploaded.' })
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Image upload failed.' })
    } finally {
      setUploadingFor(null)
    }
  }

  if (properties === null) return <p className="text-sm text-navy-500">Loading properties…</p>

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-navy-900">Your Properties</h2>
        <button onClick={() => setForm({ ...EMPTY_FORM })} className="btn-primary !py-2">
          <Plus className="h-4 w-4" /> Add Property
        </button>
      </div>

      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      {form && (
        <form onSubmit={save} className="card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy-900">{form.id ? 'Edit property' : 'New property'}</h3>
            <button type="button" onClick={() => setForm(null)} className="rounded p-1 hover:bg-navy-50"><X className="h-4 w-4" /></button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Property name *</label>
              <input required value={form.name} onChange={(e) => set({ name: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Category *</label>
              <select value={form.category} onChange={(e) => set({ category: e.target.value })} className="input">
                <option value="mens_pg">Men's PG</option>
                <option value="womens_pg">Women's PG</option>
                <option value="coliving">Co-Living</option>
              </select>
            </div>
            <div>
              <label className="label">City *</label>
              <input required value={form.city} onChange={(e) => set({ city: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Area</label>
              <input value={form.area || ''} onChange={(e) => set({ area: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Locality</label>
              <input value={form.locality || ''} onChange={(e) => set({ locality: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Pincode</label>
              <input value={form.pincode || ''} onChange={(e) => set({ pincode: e.target.value })} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Full address (private — shown only to approved tenants)</label>
            <input value={form.full_address || ''} onChange={(e) => set({ full_address: e.target.value })} className="input" />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea rows={3} value={form.description || ''} onChange={(e) => set({ description: e.target.value })} className="input" />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Starting price (₹{form.category === 'coliving' ? '/day' : '/month'})</label>
              <input type="number" min="0" value={form.min_price} onChange={(e) => set({ min_price: Number(e.target.value) })} className="input" />
            </div>
            <div>
              <label className="label">Food</label>
              <select value={form.food_included ? 'yes' : 'no'} onChange={(e) => set({ food_included: e.target.value === 'yes' })} className="input">
                <option value="no">Not included</option>
                <option value="yes">Included</option>
              </select>
            </div>
            <div>
              <label className="label">Suited for</label>
              <select value={form.target_audience} onChange={(e) => set({ target_audience: e.target.value })} className="input">
                <option value="students">Students</option>
                <option value="professionals">Working professionals</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>

          <div>
            <p className="label">Amenities</p>
            <div className="flex flex-wrap gap-1.5">
              {AMENITY_OPTIONS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => set({ amenities: form.amenities.includes(a) ? form.amenities.filter((x) => x !== a) : [...form.amenities, a] })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${form.amenities.includes(a) ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600'}`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Rules &amp; restrictions</label>
            <textarea rows={2} value={form.rules || ''} onChange={(e) => set({ rules: e.target.value })} className="input" placeholder="e.g. No smoking. Visitors allowed till 8 PM." />
          </div>

          <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save Property'}</button>
        </form>
      )}

      {properties.length === 0 ? (
        <EmptyState icon={Building2} title="No properties yet" description="Add your first property to start receiving bookings." action={<button onClick={() => setForm({ ...EMPTY_FORM })} className="btn-primary">Add Property</button>} />
      ) : (
        <div className="space-y-4">
          {properties.map((p) => (
            <div key={p.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/property/${p.id}`} className="font-semibold text-navy-900 hover:underline">{p.name}</Link>
                    <StatusBadge status={p.approval_status} />
                  </div>
                  <p className="text-sm text-navy-500">{p.city} · {(p.rooms || []).length} rooms · {p.total_beds} beds ({p.available_beds} free) · from {formatCurrency(p.min_price)}</p>
                  {p.rejection_reason && <p className="mt-1 text-xs text-red-600">Rejected: {p.rejection_reason}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="btn-secondary !py-2 !text-xs cursor-pointer">
                    <Upload className="h-3.5 w-3.5" /> {uploadingFor === p.id ? 'Uploading…' : 'Photos'}
                    <input type="file" accept="image/*" multiple hidden onChange={(e) => addImages(p.id, Array.from(e.target.files || []))} />
                  </label>
                  <button onClick={() => setForm({ ...EMPTY_FORM, ...p, amenities: p.amenities || [] })} className="btn-secondary !py-2 !text-xs"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  {p.approval_status === 'draft' && (
                    <button onClick={() => submit(p.id)} className="btn-primary !py-2 !text-xs"><Send className="h-3.5 w-3.5" /> Submit for approval</button>
                  )}
                  <button onClick={() => remove(p.id)} className="btn-danger !py-2 !text-xs"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              {p.property_images?.length > 0 && (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {p.property_images.filter((i) => !i.room_id).map((i) => (
                    <img key={i.id} src={i.url} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" />
                  ))}
                </div>
              )}
              <Link to={`/owner/rooms?property=${p.id}`} className="mt-3 inline-block text-sm font-semibold text-sky-soft-700 hover:underline">Manage rooms &amp; beds →</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
