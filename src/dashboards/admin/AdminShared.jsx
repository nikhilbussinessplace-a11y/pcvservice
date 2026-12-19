import { useEffect, useState } from 'react'
import { fetchAdminProperties, setPropertyApproval, fetchAllBookings, fetchAllCommissions, notifyUser, logAudit } from '../../services/admin/adminService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate, todayISO } from '../../utils/format'
import { Building2, CalendarClock, Percent } from 'lucide-react'

export function AdminApprovals({ category, categoryLabel }) {
  const [props, setProps] = useState(null)
  const [msg, setMsg] = useState(null)
  const [rejectId, setRejectId] = useState(null)
  const [reason, setReason] = useState('')

  const load = () => fetchAdminProperties(category).then(setProps).catch(() => setMsg({ ok: false, text: 'Could not load listings.' }))
  useEffect(() => { load() }, [category])

  const approve = async (id, name) => {
    await setPropertyApproval(id, 'approved')
    const p = props.find((x) => x.id === id)
    if (p?.owner?.user_id) await notifyUser(p.owner.user_id, 'Listing approved', `"${name}" is now live on StayNest.`, 'listing')
    await logAudit('property_approved', 'property', id, { category })
    setMsg({ ok: true, text: `"${name}" approved and published.` })
    load()
  }

  const reject = async (id, name) => {
    await setPropertyApproval(id, 'rejected', reason || 'Did not meet listing guidelines.')
    const p = props.find((x) => x.id === id)
    if (p?.owner?.user_id) await notifyUser(p.owner.user_id, 'Listing rejected', `"${name}" was rejected. ${reason}`, 'listing')
    await logAudit('property_rejected', 'property', id, { category, reason })
    setRejectId(null); setReason('')
    setMsg({ ok: true, text: `"${name}" rejected.` })
    load()
  }

  if (props === null) return <p className="text-sm text-navy-500">Loading listings…</p>

  const pending = props.filter((p) => p.approval_status === 'pending')
  const others = props.filter((p) => p.approval_status !== 'pending')

  return (
    <div className="space-y-6">
      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      <section>
        <h2 className="mb-3 text-lg font-bold text-navy-900">Pending approval ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-navy-500">No listings waiting for review.</p>
        ) : (
          <div className="space-y-3">
            {pending.map((p) => (
              <div key={p.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex gap-4">
                    {p.property_images?.[0] && <img src={p.property_images[0].url} alt="" className="h-20 w-28 rounded-xl object-cover" />}
                    <div>
                      <p className="font-semibold text-navy-900">{p.name}</p>
                      <p className="text-sm text-navy-500">{p.city} · {p.area} · from {formatCurrency(p.min_price)}/mo</p>
                      <p className="text-xs text-navy-400">Owner: {p.owner?.business_name || 'Unknown'} · {p.owner?.contact_email}</p>
                      <p className="mt-1 text-xs text-navy-400">{p.property_images?.length || 0} photo(s) · submitted {formatDate(p.created_at)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {rejectId === p.id ? (
                      <div className="flex items-center gap-2">
                        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason shown to the owner" className="input !w-64 !py-1.5 text-sm" />
                        <button onClick={() => reject(p.id, p.name)} className="btn-danger !py-2 !text-xs">Confirm reject</button>
                        <button onClick={() => setRejectId(null)} className="btn-secondary !py-2 !text-xs">Cancel</button>
                      </div>
                    ) : (
                      <>
                        <button onClick={() => approve(p.id, p.name)} className="btn-primary !py-2 !text-xs">Approve</button>
                        <button onClick={() => setRejectId(p.id)} className="btn-danger !py-2 !text-xs">Reject</button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-navy-900">All {categoryLabel} listings ({others.length})</h2>
        {others.length === 0 ? (
          <EmptyState icon={Building2} title="No listings yet" description={`Approved, rejected and draft ${categoryLabel} listings will appear here.`} />
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                  <th className="px-4 py-3">Property</th><th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Status</th><th className="px-4 py-3">Beds</th><th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {others.map((p) => (
                  <tr key={p.id} className="border-b border-navy-50">
                    <td className="px-4 py-3 font-medium text-navy-900">{p.name}</td>
                    <td className="px-4 py-3 text-navy-600">{p.city}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.approval_status} /></td>
                    <td className="px-4 py-3 text-navy-600">{p.available_beds}/{p.total_beds}</td>
                    <td className="px-4 py-3">
                      {p.approval_status === 'approved' ? (
                        <button onClick={() => setPropertyApproval(p.id, 'draft').then(load)} className="text-xs font-medium text-red-600 hover:underline">Unpublish</button>
                      ) : (
                        <button onClick={() => approve(p.id, p.name)} className="text-xs font-medium text-emerald-600 hover:underline">Approve</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export function AdminBookings({ category, categoryLabel }) {
  const [bookings, setBookings] = useState(null)

  useEffect(() => { fetchAllBookings(category).then(setBookings).catch(() => setBookings([])) }, [category])

  if (bookings === null) return <p className="text-sm text-navy-500">Loading bookings…</p>

  const counts = {
    pending: bookings.filter((b) => b.status === 'pending').length,
    approved: bookings.filter((b) => b.status === 'approved').length,
    revenue: bookings.filter((b) => b.status === 'approved').reduce((s, b) => s + (b.total_price || 0), 0),
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><p className="text-sm text-navy-500">Pending requests</p><p className="text-2xl font-bold text-navy-900">{counts.pending}</p></div>
        <div className="card p-5"><p className="text-sm text-navy-500">Approved stays</p><p className="text-2xl font-bold text-navy-900">{counts.approved}</p></div>
        <div className="card p-5"><p className="text-sm text-navy-500">Booked value</p><p className="text-2xl font-bold text-navy-900">{formatCurrency(counts.revenue)}</p></div>
      </div>

      <h2 className="text-lg font-bold text-navy-900">{categoryLabel} bookings</h2>
      {bookings.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No bookings yet" description={`Customer bookings for ${categoryLabel} properties will appear here.`} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                <th className="px-4 py-3">Customer</th><th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Type</th><th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-b border-navy-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-900">{b.customer?.full_name || 'Customer'}</p>
                    {b.customer?.phone && <p className="text-xs text-navy-400">{b.customer.phone}</p>}
                  </td>
                  <td className="px-4 py-3 text-navy-600">{b.property?.name} · {b.property?.city}</td>
                  <td className="px-4 py-3 text-navy-600 capitalize">{b.booking_type}</td>
                  <td className="px-4 py-3 text-navy-600">{formatDate(b.check_in_date)}{b.check_out_date ? ` → ${formatDate(b.check_out_date)}` : ''}</td>
                  <td className="px-4 py-3 font-medium text-navy-900">{formatCurrency(b.total_price)}</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function AdminCommissions({ source }) {
  const [rows, setRows] = useState(null)

  const load = () => fetchAllCommissions().then((all) => setRows(source ? all.filter((c) => c.source === source) : all)).catch(() => setRows([]))
  useEffect(() => { load() }, [source])

  if (rows === null) return <p className="text-sm text-navy-500">Loading commissions…</p>

  const collected = rows.filter((c) => c.status === 'collected').reduce((s, c) => s + (c.amount || 0), 0)
  const pending = rows.filter((c) => c.status !== 'collected').reduce((s, c) => s + (c.amount || 0), 0)

  const setStatus = async (id, status) => {
    const { supabase } = await import('../../services/supabase/client')
    await supabase.from('commissions').update({ status }).eq('id', id)
    load()
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5"><Percent className="h-5 w-5 text-emerald-500" /><p className="mt-2 text-sm text-navy-500">Commission collected</p><p className="text-2xl font-bold text-navy-900">{formatCurrency(collected)}</p></div>
        <div className="card p-5"><Percent className="h-5 w-5 text-amber-500" /><p className="mt-2 text-sm text-navy-500">Commission outstanding</p><p className="text-2xl font-bold text-navy-900">{formatCurrency(pending)}</p></div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Percent} title="No commission records" description="Commission entries are created as bookings and corporate deals are invoiced." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                <th className="px-4 py-3">Source</th><th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Rate</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-b border-navy-50">
                  <td className="px-4 py-3 capitalize text-navy-700">{c.source?.replace('_', ' ')}</td>
                  <td className="px-4 py-3 font-medium text-navy-900">{formatCurrency(c.amount)}</td>
                  <td className="px-4 py-3 text-navy-600">{c.rate_percent}%</td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3">
                    {c.status === 'pending' && <button onClick={() => setStatus(c.id, 'collected')} className="text-xs font-medium text-emerald-600 hover:underline">Mark collected</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
