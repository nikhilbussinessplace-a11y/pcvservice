import { useEffect, useState } from 'react'
import { fetchMyInquiries, fetchConfirmedVenueDetails, acceptQuotation } from '../../services/venues/venueService'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate } from '../../utils/format'
import { Landmark, Lock, Unlock, FileText, CreditCard } from 'lucide-react'

export default function CorporateInquiries() {
  const [inquiries, setInquiries] = useState(null)
  const [revealed, setRevealed] = useState({})
  const [error, setError] = useState('')

  const load = () => fetchMyInquiries().then(setInquiries).catch(() => setError('Could not load inquiries.'))
  useEffect(() => { load() }, [])

  const reveal = async (inquiryId) => {
    try {
      const details = await fetchConfirmedVenueDetails(inquiryId)
      setRevealed((r) => ({ ...r, [inquiryId]: details }))
    } catch {
      setRevealed((r) => ({ ...r, [inquiryId]: null }))
    }
  }

  const accept = async (quotationId) => {
    await acceptQuotation(quotationId)
    load()
  }

  if (inquiries === null) return <p className="text-sm text-navy-500">Loading corporate inquiries…</p>

  return (
    <div className="space-y-5">
      {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}

      {inquiries.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="No corporate inquiries yet"
          description="Search corporate training venues and submit a booking request to see it tracked here."
        />
      ) : (
        inquiries.map((inq) => {
          const quote = inq.quotations?.[0]
          const isConfirmed = ['confirmed', 'completed'].includes(inq.status)
          const details = revealed[inq.id]
          return (
            <div key={inq.id} className="card space-y-4 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-navy-900">{inq.venue?.public_label || 'Venue'} — {inq.city}</h3>
                    <StatusBadge status={inq.status} />
                  </div>
                  <p className="mt-1 text-sm text-navy-500">
                    {inq.company_name} · {inq.participants} participants · {formatDate(inq.start_date)} to {formatDate(inq.end_date)}
                  </p>
                  <p className="text-sm text-navy-500">Requirements: {inq.requirements?.join(', ') || '—'}</p>
                </div>
                {isConfirmed && !details && (
                  <button onClick={() => reveal(inq.id)} className="btn-soft !py-2">
                    <Unlock className="h-4 w-4" /> Reveal venue details
                  </button>
                )}
              </div>

              {/* Confidentiality notice */}
              {!isConfirmed && (
                <p className="flex items-center gap-2 rounded-xl bg-navy-50 px-3 py-2.5 text-xs text-navy-600">
                  <Lock className="h-3.5 w-3.5" />
                  The venue's real name, address and contact details are hidden until the booking is confirmed by our team.
                </p>
              )}

              {details && (
                <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  <p className="font-semibold">Confirmed venue details</p>
                  <p className="mt-1">Venue: {details.venue_name}</p>
                  <p>Address: {details.exact_address}</p>
                  <p>Contact: {details.contact_person} · {details.contact_phone}</p>
                </div>
              )}

              {/* Quotation */}
              {quote && (
                <div className="rounded-xl border border-navy-100 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 font-semibold text-navy-900"><FileText className="h-4 w-4" /> Quotation {quote.status === 'sent' && '— awaiting your approval'}</p>
                    <StatusBadge status={quote.status} />
                  </div>
                  <ul className="mt-3 space-y-1 text-sm text-navy-600">
                    {quote.quotation_items?.map((it) => (
                      <li key={it.id} className="flex justify-between">
                        <span>{it.description} × {it.quantity}</span>
                        <span>{formatCurrency(it.amount)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-navy-100 pt-3">
                    <div className="text-sm">
                      <p className="font-bold text-navy-900">Total: {formatCurrency(quote.total_amount)}</p>
                      <p className="text-xs text-navy-500">Payment: {quote.payment_status?.replace(/_/g, ' ')} · Advance paid: {formatCurrency(quote.advance_paid)} · Remaining: {formatCurrency(quote.remaining_amount)}</p>
                    </div>
                    {quote.status === 'sent' && (
                      <button onClick={() => accept(quote.id)} className="btn-primary !py-2">Accept Quotation</button>
                    )}
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-navy-400">
                    <CreditCard className="h-3.5 w-3.5" /> Payments are currently settled offline with our team — online gateway coming soon.
                  </p>
                </div>
              )}

              {/* Timeline */}
              {inq.inquiry_events?.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-navy-900">Updates</p>
                  <ul className="mt-2 space-y-1.5">
                    {inq.inquiry_events.map((ev) => (
                      <li key={ev.id} className="flex items-start gap-2 text-sm text-navy-600">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-soft-500" />
                        <span>{ev.message} <span className="text-xs text-navy-400">· {formatDate(ev.created_at)}</span></span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )
        })
      )}
    </div>
  )
}
