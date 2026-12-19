import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchMyProperties, upsertRoom, deleteRoom, setRoomStatus, uploadPropertyImage } from '../../services/owner/ownerService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency } from '../../utils/format'
import { Plus, Trash2, Upload, X, BedDouble } from 'lucide-react'

const EMPTY_ROOM = {
  id: null, room_number: '', room_type: 'double', sharing_capacity: 2, total_beds: 2,
  monthly_rent: 0, daily_price: null, weekly_price: null, has_ac: false, description: '',
}

export function OwnerRooms() {
  const [params] = useSearchParams()
  const [properties, setProperties] = useState(null)
  const [selectedId, setSelectedId] = useState(params.get('property') || '')
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState(null)

  const load = () => fetchMyProperties().then(setProperties).catch(() => setMsg({ ok: false, text: 'Could not load rooms.' }))
  useEffect(() => { load() }, [])

  const property = properties?.find((p) => p.id === selectedId)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const save = async (e) => {
    e.preventDefault()
    setMsg(null)
    try {
      await upsertRoom({ ...form, property_id: selectedId, sharing_capacity: Number(form.sharing_capacity), total_beds: Number(form.total_beds), monthly_rent: Number(form.monthly_rent) })
      setForm(null)
      load()
      setMsg({ ok: true, text: 'Room saved.' })
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    }
  }

  const uploadRoomPhoto = async (roomId, files) => {
    try {
      const { supabase } = await import('../../services/supabase/client')
      for (const file of files) {
        const url = await uploadPropertyImage(file, roomId)
        await supabase.from('property_images').insert({ property_id: selectedId, room_id: roomId, url })
      }
      load()
      setMsg({ ok: true, text: 'Room photo uploaded.' })
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Upload failed.' })
    }
  }

  if (properties === null) return <p className="text-sm text-navy-500">Loading…</p>
  if (properties.length === 0) {
    return <EmptyState icon={BedDouble} title="No properties" description="Add a property first, then manage its rooms here." />
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-navy-900">Room &amp; Bed Management</h2>
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="input max-w-xs">
          {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      {property && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-navy-500">{property.name} · {property.available_beds} of {property.total_beds} beds free</p>
            <button onClick={() => setForm({ ...EMPTY_ROOM })} className="btn-primary !py-2"><Plus className="h-4 w-4" /> Add Room</button>
          </div>

          {form && (
            <form onSubmit={save} className="card space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-navy-900">{form.id ? 'Edit room' : 'New room'}</h3>
                <button type="button" onClick={() => setForm(null)} className="rounded p-1 hover:bg-navy-50"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label">Room number / name *</label>
                  <input required value={form.room_number} onChange={(e) => set({ room_number: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Room type *</label>
                  <select value={form.room_type} onChange={(e) => {
                    const cap = { single: 1, double: 2, triple: 3, quad: 4, shared: 4 }[e.target.value]
                    set({ room_type: e.target.value, sharing_capacity: cap, total_beds: cap })
                  }} className="input">
                    <option value="single">Single</option>
                    <option value="double">Double sharing</option>
                    <option value="triple">Triple sharing</option>
                    <option value="quad">Four sharing</option>
                    <option value="shared">Shared</option>
                  </select>
                </div>
                <div>
                  <label className="label">Total beds *</label>
                  <input type="number" min="1" max="12" required value={form.total_beds} onChange={(e) => set({ total_beds: Number(e.target.value) })} className="input" />
                </div>
                <div>
                  <label className="label">Monthly rent (₹) *</label>
                  <input type="number" min="0" required value={form.monthly_rent} onChange={(e) => set({ monthly_rent: Number(e.target.value) })} className="input" />
                </div>
                {property.category === 'coliving' && (
                  <>
                    <div>
                      <label className="label">Per-day price (₹)</label>
                      <input type="number" min="0" value={form.daily_price || ''} onChange={(e) => set({ daily_price: Number(e.target.value) || null })} className="input" />
                    </div>
                    <div>
                      <label className="label">Per-week price (₹)</label>
                      <input type="number" min="0" value={form.weekly_price || ''} onChange={(e) => set({ weekly_price: Number(e.target.value) || null })} className="input" />
                    </div>
                  </>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm text-navy-700">
                <input type="checkbox" checked={form.has_ac} onChange={(e) => set({ has_ac: e.target.checked })} className="h-4 w-4 accent-sky-soft-600" />
                AC room
              </label>
              <button type="submit" className="btn-primary">Save Room</button>
            </form>
          )}

          {property.rooms?.length === 0 ? (
            <EmptyState icon={BedDouble} title="No rooms yet" description="Add rooms so customers can pick a bed and request a booking." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {property.rooms.map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-navy-900">Room {r.room_number}</p>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-sm text-navy-500">
                    {r.room_type} · {r.occupied_beds}/{r.total_beds} beds occupied · {formatCurrency(r.monthly_rent)}/mo
                    {property.category === 'coliving' && r.daily_price ? ` · ${formatCurrency(r.daily_price)}/day` : ''}
                  </p>
                  {r.has_ac && <p className="mt-1 text-xs font-medium text-sky-soft-700">AC</p>}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <select
                      value={r.status}
                      onChange={(e) => setRoomStatus(r.id, e.target.value).then(load)}
                      className="input !w-auto !py-1.5 text-xs"
                    >
                      <option value="available">Available</option>
                      <option value="partially_occupied">Partially occupied</option>
                      <option value="fully_occupied">Fully occupied</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                    <label className="btn-secondary !py-1.5 !text-xs cursor-pointer">
                      <Upload className="h-3.5 w-3.5" /> Photo
                      <input type="file" accept="image/*" hidden onChange={(e) => uploadRoomPhoto(r.id, Array.from(e.target.files || []))} />
                    </label>
                    <button onClick={() => setForm({ ...EMPTY_ROOM, ...r })} className="btn-secondary !py-1.5 !text-xs">Edit</button>
                    <button onClick={() => window.confirm('Delete this room?') && deleteRoom(r.id).then(load)} className="btn-danger !py-1.5 !text-xs"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>

                  {r.property_images?.length > 0 && (
                    <div className="mt-2 flex gap-2">
                      {r.property_images.map((i) => <img key={i.id} src={i.url} alt="" className="h-14 w-20 rounded-lg object-cover" />)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
