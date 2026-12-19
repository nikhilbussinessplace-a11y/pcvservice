export function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function addDays(dateStr, days) {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function daysBetween(start, end) {
  if (!start || !end) return 0
  const a = new Date(start)
  const b = new Date(end)
  return Math.max(0, Math.round((b - a) / 86400000))
}

export function statusBadgeClass(status) {
  const map = {
    approved: 'bg-emerald-50 text-emerald-700',
    active: 'bg-emerald-50 text-emerald-700',
    paid: 'bg-emerald-50 text-emerald-700',
    completed: 'bg-emerald-50 text-emerald-700',
    confirmed: 'bg-emerald-50 text-emerald-700',
    fully_paid: 'bg-emerald-50 text-emerald-700',
    accepted: 'bg-emerald-50 text-emerald-700',
    collected: 'bg-emerald-50 text-emerald-700',
    available: 'bg-sky-50 text-sky-700',
    partially_occupied: 'bg-amber-50 text-amber-700',
    pending: 'bg-amber-50 text-amber-700',
    pending_approval: 'bg-amber-50 text-amber-700',
    draft: 'bg-slate-100 text-slate-600',
    under_review: 'bg-amber-50 text-amber-700',
    checking_availability: 'bg-amber-50 text-amber-700',
    awaiting_customer_approval: 'bg-amber-50 text-amber-700',
    payment_pending: 'bg-amber-50 text-amber-700',
    advance_paid: 'bg-amber-50 text-amber-700',
    quotation_sent: 'bg-sky-50 text-sky-700',
    contacted: 'bg-sky-50 text-sky-700',
    new_inquiry: 'bg-sky-50 text-sky-700',
    open: 'bg-sky-50 text-sky-700',
    in_progress: 'bg-amber-50 text-amber-700',
    notice_period: 'bg-amber-50 text-amber-700',
    overdue: 'bg-red-50 text-red-700',
    rejected: 'bg-red-50 text-red-700',
    cancelled: 'bg-red-50 text-red-700',
    suspended: 'bg-red-50 text-red-700',
    maintenance: 'bg-red-50 text-red-700',
    fully_occupied: 'bg-navy-50 text-navy-700',
    checked_out: 'bg-slate-100 text-slate-600',
    resolved: 'bg-emerald-50 text-emerald-700',
    closed: 'bg-slate-100 text-slate-600',
    sent: 'bg-sky-50 text-sky-700',
    invoiced: 'bg-sky-50 text-sky-700',
  }
  return map[status] || 'bg-slate-100 text-slate-600'
}

export function statusLabel(status) {
  return (status || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
