import { Link } from 'react-router-dom'
import { Star, MapPin, Utensils, BedDouble, Wifi, Car, Shirt, Wind, Shield, Sparkles, Zap, MoveVertical, Bell, Sofa, Presentation, PenTool, Volume2, Coffee, CupSoda, Users } from 'lucide-react'

const amenityIcons = {
  'Wi-Fi': Wifi,
  AC: Wind,
  Laundry: Shirt,
  Parking: Car,
  Furnished: Sofa,
  'Food Included': Utensils,
  'Power Backup': Zap,
  'CCTV Security': Shield,
  Housekeeping: Sparkles,
  Projector: Presentation,
  Whiteboard: PenTool,
  'Sound System': Volume2,
  Lunch: Utensils,
  'Tea / Coffee': CupSoda,
  Lift: MoveVertical,
  Reception: Bell,
}

export function AmenityChip({ name }) {
  const Icon = amenityIcons[name] || Sparkles
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-700">
      <Icon className="h-3.5 w-3.5" />
      {name}
    </span>
  )
}

export function StarRating({ rating, count, size = 'sm' }) {
  const cls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  return (
    <span className="inline-flex items-center gap-1">
      <Star className={`${cls} fill-amber-400 text-amber-400`} />
      <span className="text-sm font-semibold text-navy-900">{Number(rating || 0).toFixed(1)}</span>
      {count !== undefined && <span className="text-xs text-navy-500">({count})</span>}
    </span>
  )
}

export function StatusBadge({ status }) {
  const cls = {
    approved: 'bg-emerald-50 text-emerald-700',
    active: 'bg-emerald-50 text-emerald-700',
    paid: 'bg-emerald-50 text-emerald-700',
    completed: 'bg-emerald-50 text-emerald-700',
    confirmed: 'bg-emerald-50 text-emerald-700',
    fully_paid: 'bg-emerald-50 text-emerald-700',
    accepted: 'bg-emerald-50 text-emerald-700',
    available: 'bg-sky-50 text-sky-700',
    partially_occupied: 'bg-amber-50 text-amber-700',
    pending: 'bg-amber-50 text-amber-700',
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
    draft: 'bg-slate-100 text-slate-600',
  }[status] || 'bg-slate-100 text-slate-600'

  return (
    <span className={`badge ${cls}`}>{(status || '').replace(/_/g, ' ')}</span>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 bg-white px-6 py-14 text-center">
      {Icon && <Icon className="mb-3 h-10 w-10 text-navy-300" />}
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-navy-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-navy-500 sm:text-base">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function SharingTypeLabel({ type }) {
  const labels = { single: 'Single', double: 'Double', triple: 'Triple', quad: 'Four sharing', shared: 'Shared' }
  return <span className="inline-flex items-center gap-1 text-sm text-navy-600"><Users className="h-3.5 w-3.5" />{labels[type] || type}</span>
}

export function CardImage({ src, alt, className = 'h-48' }) {
  if (!src) {
    return (
      <div className={`${className} w-full rounded-xl bg-navy-100`} />
    )
  }
  return (
    <img
      src={src}
      alt={alt || ''}
      loading="lazy"
      className={`${className} w-full rounded-xl object-cover transition-transform duration-300 group-hover:scale-[1.03]`}
    />
  )
}

export { Link }
