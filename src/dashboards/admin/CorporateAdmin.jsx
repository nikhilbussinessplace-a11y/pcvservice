import { useEffect, useState } from 'react'
import { notifyUser, logAudit, setVenueVerification, assignVenueLabel, fetchAllVenues } from '../../services/admin/adminService'
import { fetchAllInquiries, updateInquiry, createQuotation, updateQuotation } from '../../services/venues/venueService'
import { fetchVenueAvailability, setVenueDayStatus } from '../../services/venues/venueService'
import { supabase } from '../../services/supabase/client'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate, todayISO, addDays } from '../../utils/format'
import { Landmark, FileText, Building2, X, CalendarDays } from 'lucide-react'

export const INQUIRY_STATUSES = [
  'new_inquiry', 'under_review', 'contacted', 'checking_availability', 'quotation_sent',
  'awaiting_customer_approval', 'payment_pending', 'confirmed', 'completed', 'cancelled',
]

const STATUS_LABELS = {
  new_inquiry: 'New Inquiry', under_review: 'Under Review', contacted: 'Contacted',
  checking_availability: 'Checking Availability', quotation_sent: 'Quotation Sent',
  awaiting_customer_approval: 'Awaiting Customer Approval', payment_pending: 'Payment Pending',
  confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled',
}

export function CorporateAdminDashboard() {
  const [inquiries, setInquiries] = useState(null)
  const [venues, setVenues] = useState(null)
  const [tab, setTab] = useState('open')
  const [detail, setDetail] = useState(null)
  const [quoteForm, setQuoteForm] = useState(null)
  const [msg, setMsg] = useState(null)

  const load = () => {
    fetchAllInquiries().then(setInquiries).catch(() => setInquiries([]))
    fetchAllVenues().then(setVenues).catch(() => setVenues([]))
  }
  useEffect(() => { load() }, [])

  const say = (ok, text) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 4000) }

  const setStatus = async (inq, status) => {
    try {
      await updateInquiry(inq.id, { status })
      await logAudit('inquiry_status_update', 'venue_inquiry', inq.id, { status })
      await notifyUser(inq.user_id, 'Inquiry update', `Your training inquiry for ${inq.company_name} is now "${STATUS_LABELS[status]}".`, 'quotation')
      say(true, `Status updated to "${STATUS_LABELS[status]}".`)
      load()
    } catch (err) { say(false, err.message) }
  }

  const submitQuotation = async (e) => {
    e.preventDefault()
    try {
      const f = quoteForm
      const total = f.items.reduce((s, it) => s + it.quantity * it.unit_price, 0)
      const quotation = {
        inquiry_id: f.inquiry_id,
        total_amount: total,
        status: 'sent',
        valid_until: f.valid_until,
        payment_status: 'pending',
        advance_paid: 0,
        remaining_amount: total,
        notes: f.notes,
      }
      await createQuotation(quotation, f.items.filter((it) => it.description))
      await updateInquiry(f.inquiry_id, { status: 'quotation_sent' })
      const inq = inquiries.find((i) => i.id === f.inquiry_id)
      if (inq) await notifyUser(inq.user_id, 'Quotation ready', `A quotation of ${formatCurrency(total)} is ready for your ${inq.company_name} training inquiry.`, 'quotation')
      await logAudit('quotation_sent', 'quotation', f.inquiry_id, { total })
      setQuoteForm(null)
      say(true, 'Quotation sent to the customer.')
      load()
    } catch (err) { say(false, err.message) }
  }

  const recordPayment = async (inq) => {
    try {
      const q = inq.quotations?.[0]
      if (!q) return
      await updateQuotation(q.id, { payment_status: 'advance_paid', advance_paid: Math.round(q.total_amount * 0.3), remaining_amount: q.total_amount - Math.round(q.total_amount * 0.3) })
      await updateInquiry(inq.id, { status: 'payment_pending' })
      await notifyUser(inq.user_id, 'Payment received', 'We have recorded your advance payment for the training booking.', 'payment')
      say(true, 'Advance payment recorded.')
      load()
    } catch (err) { say(false, err.message) }
  }

  const confirmBooking = async (inq) => {
    try {
      await updateInquiry(inq.id, { status: 'confirmed' })
      const q = inq.quotations?.[0]
      if (q) await updateQuotation(q.id, { payment_status: 'fully_paid', advance_paid: q.total_amount, remaining_amount: 0 })
      // Reserve the venue days so partners see them as reserved
      if (inq.venue_id) {
        const d = new Date(inq.start_date)
        const until = new Date(inq.end_date)
        while (d <= until) {
          await setVenueDayStatus(inq.venue_id, d.toISOString().slice(0, 10), 'reserved')
          d.setDate(d.getDate() + 1)
        }
      }
      await logAudit('booking_confirmed', 'venue_inquiry', inq.id, {})
      await notifyUser(inq.user_id, 'Booking confirmed', 'Your training venue booking is confirmed. Full venue name, address and contact details are now visible in your dashboard.', 'booking')
      say(true, 'Booking confirmed — venue identity now visible to the customer.')
      load()
    } catch (err) { say(false, err.message) }
  }

  if (inquiries === null || venues === null) return <p className="text-sm text-navy-500">Loading corporate desk…</p>

  const open = inquiries.filter((i) => !['completed', 'cancelled'].includes(i.status))
  const closed = inquiries.filter((i) => ['completed', 'cancelled'].includes(i.status))
  const rows = tab === 'open' ? open : tab === 'closed' ? closed : open.filter((i) => i.status === 'quotation_sent' || i.status === 'awaiting_customer_approval')

  return (
    <div className="space-y-6">
      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      <div className="flex flex-wrap gap-2">
        {[['open', `Open (${open.length})`], ['action', `Needs action (${open.filter((i) => i.status === 'quotation_sent' || i.status === 'awaiting_customer_approval').length})`], ['closed', `Closed (${closed.length})`]].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)} className={`rounded-full border px-4 py-2 text-sm font-medium ${tab === v ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300'}`}>{l}</button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Landmark} title="No inquiries in this view" description="Corporate training inquiries submitted from the public venue search will appear here." />
      ) : (
        <div className="space-y-3">
          {rows.map((i) => (
            <div key={i.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy-900">{i.company_name}</p>
                    <StatusBadge status={i.status} />
                    {i.assigned_label && <span className="badge bg-navy-900 text-white">{i.assigned_label}</span>}
                  </div>
                  <p className="mt-1 text-sm text-navy-600">
                    {i.participants} participants · {formatDate(i.start_date)} → {formatDate(i.end_date)} · {i.city || 'City TBD'} · Venue: {i.venue?.public_label || 'Unassigned'}
                  </p>
                  <p className="text-xs text-navy-400">{i.contact_person} · {i.company_email} · {i.phone_number}</p>
                  {i.quotations?.length > 0 && (
                    <p className="mt-1 text-sm font-medium text-navy-800">
                      Quotation: {formatCurrency(i.quotations[0].total_amount)} · payment {i.quotations[0].payment_status?.replace(/_/g, ' ')}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setDetail(detail === i.id ? null : i.id)} className="btn-secondary !py-2 !text-xs">{detail === i.id ? 'Hide' : 'Details'}</button>
                  {!i.quotations?.length && <button onClick={() => setQuoteForm({ inquiry_id: i.id, valid_until: addDays(todayISO(), 7), notes: '', items: [{ description: `Venue hire — ${i.venue?.public_label || 'Venue'} (per day)`, quantity: 1, unit_price: i.venue?.per_day_price || 0 }] })} className="btn-primary !py-2 !text-xs">Prepare quotation</button>}
                  {i.quotations?.length > 0 && i.quotations[0].payment_status === 'pending' && (
                    <button onClick={() => recordPayment(i)} className="btn-primary !py-2 !text-xs">Record advance payment</button>
                  )}
                  {i.quotations?.length > 0 && !['confirmed', 'completed'].includes(i.status) && (
                    <button onClick={() => confirmBooking(i)} className="btn-primary !py-2 !text-xs">Confirm booking</button>
                  )}
                  {!['completed', 'cancelled'].includes(i.status) && (
                    <button onClick={() => setStatus(i, 'cancelled')} className="btn-danger !py-2 !text-xs">Cancel</button>
                  )}
                </div>
              </div>

              {detail === i.id && (
                <div className="mt-4 space-y-4 border-t border-navy-100 pt-4">
                  {i.requirements?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">Requirements</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">{i.requirements.map((r) => <span key={r} className="badge bg-navy-50 text-navy-700">{r}</span>)}</div>
                    </div>
                  )}
                  {i.notes && <p className="text-sm text-navy-600">Customer note: "{i.notes}"</p>}

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">Workflow</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {INQUIRY_STATUSES.filter((s) => !['confirmed', 'cancelled'].includes(s) || true).map((s) => (
                        <button key={s} onClick={() => setStatus(i, s)} disabled={s === i.status}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium disabled:opacity-90 ${s === i.status ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300'}`}>
                          {STATUS_LABELS[s]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {i.quotations?.[0]?.quotation_items?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">Quotation items</p>
                      <table className="mt-2 w-full max-w-lg text-sm">
                        <tbody>
                          {i.quotations[0].quotation_items.map((it) => (
                            <tr key={it.id}>
                              <td className="py-1 pr-4 text-navy-600">{it.description}</td>
                              <td className="py-1 pr-4 text-right text-navy-600">×{it.quantity}</td>
                              <td className="py-1 text-right font-medium text-navy-900">{formatCurrency(it.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <VenueAdminPanel inquiry={i} venues={venues} onChanged={load} say={say} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {quoteForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4" onClick={() => setQuoteForm(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={submitQuotation} className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-bold text-navy-900"><FileText className="h-5 w-5" /> Prepare quotation</h3>
              <button type="button" onClick={() => setQuoteForm(null)} className="rounded p-1 hover:bg-navy-50"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-3">
              {quoteForm.items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_80px_110px] gap-2">
                  <input placeholder="Line item description" value={it.description} onChange={(e) => setQuoteForm((f) => ({ ...f, items: f.items.map((x, i) => i === idx ? { ...x, description: e.target.value } : x) }))} className="input" />
                  <input type="number" min="0" value={it.quantity} onChange={(e) => setQuoteForm((f) => ({ ...f, items: f.items.map((x, i) => i === idx ? { ...x, quantity: Number(e.target.value) } : x) }))} className="input" placeholder="Qty" />
                  <input type="number" min="0" value={it.unit_price} onChange={(e) => setQuoteForm((f) => ({ ...f, items: f.items.map((x, i) => i === idx ? { ...x, unit_price: Number(e.target.value) } : x) }))} className="input" placeholder="₹" />
                </div>
              ))}
              <button type="button" onClick={() => setQuoteForm((f) => ({ ...f, items: [...f.items, { description: '', quantity: 1, unit_price: 0 }] }))} className="btn-secondary !py-2 !text-xs">Add line item</button>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Valid until</label>
                  <input type="date" required value={quoteForm.valid_until} onChange={(e) => setQuoteForm((f) => ({ ...f, valid_until: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="label">Notes</label>
                  <input value={quoteForm.notes} onChange={(e) => setQuoteForm((f) => ({ ...f, notes: e.target.value }))} className="input" placeholder="Optional notes on the quotation" />
                </div>
              </div>
              <p className="text-sm font-semibold text-navy-900">Total: {formatCurrency(quoteForm.items.reduce((s, it) => s + it.quantity * it.unit_price, 0))}</p>
              <button type="submit" className="btn-primary w-full">Send quotation to customer</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

function VenueAdminPanel({ inquiry, venues, onChanged, say }) {
  const [availability, setAvailability] = useState(null)
  const [venueId, setVenueId] = useState(inquiry.venue_id || '')

  useEffect(() => {
    if (!venueId) return
    fetchVenueAvailability(venueId).then((rows) => setAvailability(rows.filter((r) => r.date >= todayISO() && r.status !== 'available').slice(0, 8))).catch(() => setAvailability([]))
  }, [venueId])

  const relabel = async (id, label) => {
    try {
      await assignVenueLabel(id, label)
      await updateInquiry(inquiry.id, { assigned_label: label })
      say(true, `Label set to ${label}.`)
      onChanged()
    } catch (err) { say(false, err.message) }
  }

  const toggleBlock = async (venueId, date, current) => {
    try {
      await setVenueDayStatus(venueId, date, current === 'blocked' ? 'available' : 'blocked')
      say(true, `${date} ${current === 'blocked' ? 'opened' : 'blocked'} for ${venues.find((v) => v.id === venueId)?.public_label}.`)
      setAvailability((a) => a ? a.filter((r) => !(r.date === date)) : a)
      onChanged()
    } catch (err) { say(false, err.message) }
  }

  return (
    <div className="grid gap-4 border-t border-navy-100 pt-4 md:grid-cols-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">Assign anonymous label</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {venues.slice(0, 8).map((v) => (
            <span key={v.id} className="flex items-center gap-1 rounded-full border border-navy-200 px-2 py-1 text-xs">
              <button onClick={() => relabel(v.id, v.public_label)} className={`font-medium ${inquiry.venue_id === v.id ? 'text-navy-900' : 'text-navy-500 hover:text-navy-800'}`} title="Point this inquiry at this venue">
                {v.public_label}
              </button>
              <button onClick={() => relabel(v.id, v.public_label)} className="text-navy-400 hover:text-navy-800" title="Assign this label to the inquiry"><CalendarDays className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-navy-400">Selecting a venue links the inquiry to that partner property and stamps its anonymous label on the customer's view.</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">Partner availability (next blocked/reserved days)</p>
        {venueId && availability?.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {availability.map((a) => (
              <button key={a.id} onClick={() => toggleBlock(venueId, a.date, a.status)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${a.status === 'reserved' ? 'bg-sky-soft-100 text-sky-soft-700' : 'bg-red-50 text-red-700 hover:opacity-80'}`}>
                {a.date} · {a.status === 'reserved' ? 'reserved' : 'unblock'}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-navy-400">No blocked days coming up for this venue.</p>
        )}
      </div>
    </div>
  )
}
