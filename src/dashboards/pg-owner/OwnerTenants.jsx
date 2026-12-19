import { useEffect, useState } from 'react'
import { fetchMyTenants, upsertTenant, checkOutTenant, fetchMyProperties } from '../../services/owner/ownerService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate, todayISO } from '../../utils/format'
import { Plus, Users, X } from 'lucide-react'

const EMPTY = { id: null, property_id: '', room_id: '', bed_id: '', full_name: '', phone: '', email: '', check_in_date: todayISO(), monthly_rent: 0, security_deposit: 0, next_due_date: '' }

export function OwnerTenants() {
  const [tenants, setTenants] = useState(null)
  const [properties, setProperties] = useState([])
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState(null)

  const load = () => Promise.all([fetchMyTenants(), fetchMyProperties()])
    .then(([t, p]) => { setTenants(t); setProperties(p) })
    .catch(() => setMsg({ ok: false, text: 'Could not load tenants.' }))
  useEffect(() => { load() }, [])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const property = properties.find((p) => p.id === form?.property_id)
  const room = property?.rooms?.find((r) => r.id === form?.room_id)

  const save = async (e) => {
    e.preventDefault()
    setMsg(null)
    try {
      await upsertTenant({
        ...form,
        property_id: form.property_id,
        room_id: form.room_id,
        bed_id: form.bed_id || null,
        monthly_rent: Number(form.monthly_rent),
        security_deposit: Number(form.security_deposit),
      })
      setForm(null)
      load()
      setMsg({ ok: true, text: 'Tenant saved.' })
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    }
  }

  if (tenants === null) return <p className="text-sm text-navy-500">Loading tenants…</p>

  const active = tenants.filter((t) => t.status === 'active')
  const past = tenants.filter((t) => t.status !== 'active')

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-navy-900">Tenant Management</h2>
        {properties.length > 0 && (
          <button onClick={() => setForm({ ...EMPTY, property_id: properties[0].id })} className="btn-primary !py-2">
            <Plus className="h-4 w-4" /> Add Tenant
          </button>
        )}
      </div>

      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      {form && (
        <form onSubmit={save} className="card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy-900">{form.id ? 'Edit tenant' : 'New tenant'}</h3>
            <button type="button" onClick={() => setForm(null)} className="rounded p-1 hover:bg-navy-50"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Property *</label>
              <select required value={form.property_id} onChange={(e) => set({ property_id: e.target.value, room_id: '', bed_id: '' })} className="input">
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Room *</label>
              <select required value={form.room_id} onChange={(e) => set({ room_id: e.target.value, bed_id: '' })} className="input">
                <option value="">Select room</option>
                {property?.rooms?.filter((r) => r.status !== 'maintenance').map((r) => (
                  <option key={r.id} value={r.id}>Room {r.room_number} ({r.total_beds - r.occupied_beds} free)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Bed</label>
              <select value={form.bed_id} onChange={(e) => set({ bed_id: e.target.value })} className="input">
                <option value="">Not assigned</option>
                {room && <option value="">Assign later</option>}
              </select>
            </div>
            <div>
              <label className="label">Tenant name *</label>
              <input required value={form.full_name} onChange={(e) => set({ full_name: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Phone *</label>
              <input required value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" value={form.email || ''} onChange={(e) => set({ email: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Check-in date *</label>
              <input type="date" required value={form.check_in_date} onChange={(e) => set({ check_in_date: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Monthly rent *</label>
              <input type="number" required min="0" value={form.monthly_rent} onChange={(e) => set({ monthly_rent: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Security deposit</label>
              <input type="number" min="0" value={form.security_deposit} onChange={(e) => set({ security_deposit: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Next rent due date</label>
              <input type="date" value={form.next_due_date || ''} onChange={(e) => set({ next_due_date: e.target.value })} className="input" />
            </div>
          </div>
          <button type="submit" className="btn-primary">Save Tenant</button>
        </form>
      )}

      {active.length === 0 ? (
        <EmptyState icon={Users} title="No active tenants" description="Tenants you add will appear here with rent tracking." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Property / Room</th>
                <th className="px-4 py-3">Check-in</th>
                <th className="px-4 py-3">Rent</th>
                <th className="px-4 py-3">Deposit</th>
                <th className="px-4 py-3">Next due</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {active.map((t) => (
                <tr key={t.id} className="border-b border-navy-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-900">{t.full_name}</p>
                    <p className="text-xs text-navy-400">{t.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-navy-600">{t.property?.name}<br /><span className="text-xs text-navy-400">Room {t.room?.room_number}</span></td>
                  <td className="px-4 py-3 text-navy-600">{formatDate(t.check_in_date)}</td>
                  <td className="px-4 py-3 font-medium text-navy-900">{formatCurrency(t.monthly_rent)}</td>
                  <td className="px-4 py-3 text-navy-600">{formatCurrency(t.security_deposit)}</td>
                  <td className="px-4 py-3 text-navy-600">{formatDate(t.next_due_date)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => window.confirm(`Record check-out for ${t.full_name}?`) && checkOutTenant(t.id, t.bed_id).then(load)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Record check-out
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {past.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-bold text-navy-900">Past tenants</h3>
          <div className="space-y-2">
            {past.map((t) => (
              <div key={t.id} className="card flex items-center justify-between p-4">
                <p className="text-sm text-navy-700">{t.full_name} · {t.property?.name}</p>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
