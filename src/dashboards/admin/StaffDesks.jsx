import { useEffect, useState } from 'react'
import { fetchSupportTickets, notifyUser } from '../../services/admin/adminService'
import { supabase } from '../../services/supabase/client'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatDate } from '../../utils/format'
import { LifeBuoy, CalendarClock } from 'lucide-react'

export function SupportDesk() {
  const [tickets, setTickets] = useState(null)
  const [reply, setReply] = useState({})
  const [msg, setMsg] = useState(null)

  const load = () => fetchSupportTickets().then(setTickets).catch(() => setTickets([]))
  useEffect(() => { load() }, [])

  const respond = async (t, status) => {
    try {
      await supabase.from('support_tickets').update({ status, admin_response: reply[t.id] || t.admin_response || 'Handled by support.' }).eq('id', t.id)
      if (t.user_id) await notifyUser(t.user_id, 'Support ticket update', `Your ticket "${t.subject}" is now ${status.replace('_', ' ')}.`, 'info')
      setMsg({ ok: true, text: `Ticket "${t.subject}" updated.` })
      load()
    } catch (err) { setMsg({ ok: false, text: err.message }) }
  }

  if (tickets === null) return <p className="text-sm text-navy-500">Loading tickets…</p>

  return (
    <div className="space-y-5">
      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
      {tickets.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No support tickets" description="Customer tickets from the Support page will appear here." />
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><p className="font-semibold text-navy-900">{t.subject}</p><StatusBadge status={t.status} /></div>
                  <p className="mt-1 text-sm text-navy-600">{t.message}</p>
                  <p className="mt-1 text-xs text-navy-400">{t.category} · priority {t.priority} · {formatDate(t.created_at)}</p>
                  {t.admin_response && <p className="mt-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-700">{t.admin_response}</p>}
                </div>
                <div className="w-full max-w-xs space-y-2">
                  <input value={reply[t.id] || ''} onChange={(e) => setReply((r) => ({ ...r, [t.id]: e.target.value }))} placeholder="Reply to the customer" className="input !py-1.5 text-sm" />
                  <div className="flex flex-wrap gap-1.5">
                    <button onClick={() => respond(t, 'in_progress')} className="btn-secondary !py-1.5 !text-xs">In progress</button>
                    <button onClick={() => respond(t, 'resolved')} className="btn-primary !py-1.5 !text-xs">Resolve</button>
                    <button onClick={() => respond(t, 'closed')} className="btn-secondary !py-1.5 !text-xs">Close</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function FinanceDesk() {
  const [bookings, setBookings] = useState(null)
  const [inquiries, setInquiries] = useState(null)

  useEffect(() => {
    supabase.from('bookings').select('id, user_id, booking_type, total_price, status, created_at, property:properties ( name, category )')
      .order('created_at', { ascending: false }).then(async ({ data: rows }) => {
        const list = rows || []
        const ids = [...new Set(list.map((b) => b.user_id).filter(Boolean))]
        const { data: customers } = ids.length
          ? await supabase.from('profiles').select('id, full_name').in('id', ids)
          : { data: [] }
        const byId = Object.fromEntries((customers || []).map((c) => [c.id, c]))
        setBookings(list.map((b) => ({ ...b, customer: byId[b.user_id] || null })))
      })
    supabase.from('venue_inquiries').select('id, company_name, status, start_date, end_date, quotations ( total_amount, payment_status, advance_paid, remaining_amount )')
      .order('created_at', { ascending: false }).then(({ data }) => setInquiries(data || []))
  }, [])

  if (!bookings || !inquiries) return <p className="text-sm text-navy-500">Loading payments…</p>

  const stayRevenue = bookings.filter((b) => b.status === 'approved').reduce((s, b) => s + (b.total_price || 0), 0)
  const corporateRevenue = inquiries.flatMap((i) => i.quotations || []).filter((q) => q.payment_status === 'fully_paid').reduce((s, q) => s + q.total_amount, 0)
  const outstanding = inquiries.flatMap((i) => i.quotations || []).filter((q) => q.payment_status !== 'fully_paid').reduce((s, q) => s + (q.remaining_amount || 0), 0)

  const upcoming = inquiries.filter((i) => i.start_date >= new Date().toISOString().slice(0, 10) && !['cancelled', 'completed'].includes(i.status))

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><p className="text-sm text-navy-500">Stays revenue (booked)</p><p className="text-2xl font-bold text-navy-900">₹{stayRevenue.toLocaleString('en-IN')}</p></div>
        <div className="card p-5"><p className="text-sm text-navy-500">Corporate revenue (paid)</p><p className="text-2xl font-bold text-navy-900">₹{corporateRevenue.toLocaleString('en-IN')}</p></div>
        <div className="card p-5"><p className="text-sm text-navy-500">Corporate outstanding</p><p className="text-2xl font-bold text-navy-900">₹{outstanding.toLocaleString('en-IN')}</p></div>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold text-navy-900">Stay bookings</h2>
        {bookings.length === 0 ? <p className="text-sm text-navy-500">No bookings yet.</p> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead><tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                <th className="px-4 py-3">Customer</th><th className="px-4 py-3">Property</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th>
              </tr></thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className="border-b border-navy-50">
                    <td className="px-4 py-3 text-navy-900">{b.customer?.full_name || 'Customer'}</td>
                    <td className="px-4 py-3 text-navy-600">{b.property?.name}</td>
                    <td className="px-4 py-3 font-medium text-navy-900">₹{(b.total_price || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-navy-900">Corporate quotations & payments</h2>
        {inquiries.length === 0 ? <p className="text-sm text-navy-500">No corporate inquiries yet.</p> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead><tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                <th className="px-4 py-3">Company</th><th className="px-4 py-3">Quotation</th><th className="px-4 py-3">Paid</th><th className="px-4 py-3">Remaining</th><th className="px-4 py-3">Payment status</th>
              </tr></thead>
              <tbody>
                {inquiries.flatMap((i) => (i.quotations || []).map((q) => (
                  <tr key={q.id} className="border-b border-navy-50">
                    <td className="px-4 py-3 font-medium text-navy-900">{i.company_name}</td>
                    <td className="px-4 py-3 text-navy-600">₹{q.total_amount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-navy-600">₹{(q.advance_paid || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-navy-600">₹{(q.remaining_amount || 0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3"><StatusBadge status={q.payment_status} /></td>
                  </tr>
                )))}
                {inquiries.flatMap((i) => i.quotations || []).length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-navy-400">No quotations issued yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-navy-900"><CalendarClock className="h-5 w-5 text-navy-400" /> Upcoming corporate events</h2>
          <div className="card divide-y divide-navy-50">
            {upcoming.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <p className="font-medium text-navy-900">{i.company_name} <span className="font-normal text-navy-500">· {i.start_date} → {i.end_date}</span></p>
                <StatusBadge status={i.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
