import { useEffect, useState } from 'react'
import { fetchPartnerVenues } from '../../services/owner/ownerService'
import { fetchVenueAvailability, setVenueDayStatus } from '../../services/venues/venueService'
import { EmptyState } from '../../components/common/UI'
import { todayISO, addDays } from '../../utils/format'
import { CalendarDays, ChevronLeft, ChevronRight, Lock, Unlock, Ban } from 'lucide-react'

export function PartnerAvailability() {
  const [venues, setVenues] = useState(null)
  const [selectedId, setSelectedId] = useState('')
  const [monthOffset, setMonthOffset] = useState(0)
  const [days, setDays] = useState({})
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    fetchPartnerVenues().then((v) => {
      setVenues(v)
      if (v.length && !selectedId) setSelectedId(v[0].id)
    }).catch(() => setMsg({ ok: false, text: 'Could not load venues.' }))
  }, [])

  const loadCalendar = () => {
    if (!selectedId) return
    fetchVenueAvailability(selectedId).then((rows) => {
      const map = {}
      for (const r of rows) map[r.date] = r
      setDays(map)
    })
  }
  useEffect(() => { loadCalendar() }, [selectedId])

  if (venues === null) return <p className="text-sm text-navy-500">Loading…</p>
  if (venues.length === 0) return <EmptyState icon={CalendarDays} title="No venues" description="Add a venue first to manage its availability." />

  const base = new Date()
  base.setDate(1)
  base.setMonth(base.getMonth() + monthOffset)
  const year = base.getFullYear()
  const month = base.getMonth()
  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`

  const toggle = async (date) => {
    if (date < todayISO()) return
    const current = days[date]
    const nextStatus = current?.status === 'available' ? 'blocked' : 'available'
    await setVenueDayStatus(selectedId, date, nextStatus)
    setMsg({ ok: true, text: `${date} marked ${nextStatus}.` })
    loadCalendar()
  }

  const reservedCount = Object.values(days).filter((d) => d.status === 'reserved' && d.date?.startsWith(monthKey)).length
  const blockedCount = Object.values(days).filter((d) => d.status === 'blocked' && d.date?.startsWith(monthKey)).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-navy-900">Availability Calendar</h2>
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="input max-w-xs">
          {venues.map((v) => <option key={v.id} value={v.id}>{v.venue_name || 'Venue'} ({v.public_label})</option>)}
        </select>
      </div>

      {msg && <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">{msg.text}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <button onClick={() => setMonthOffset((m) => m - 1)} className="btn-secondary !p-2"><ChevronLeft className="h-4 w-4" /></button>
            <p className="font-semibold text-navy-900">{base.toLocaleString('en', { month: 'long', year: 'numeric' })}</p>
            <button onClick={() => setMonthOffset((m) => m + 1)} className="btn-secondary !p-2"><ChevronRight className="h-4 w-4" /></button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-navy-400">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} className="py-1">{d}</span>)}
            {[...Array(firstDow)].map((_, i) => <span key={`e${i}`} />)}
            {[...Array(daysInMonth)].map((_, i) => {
              const date = `${monthKey}-${String(i + 1).padStart(2, '0')}`
              const day = days[date]
              const past = date < todayISO()
              const status = day?.status || 'available'
              const cls = past
                ? 'bg-slate-50 text-navy-300'
                : status === 'reserved'
                  ? 'bg-sky-soft-600 text-white'
                  : status === 'blocked'
                    ? 'bg-red-500 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              return (
                <button
                  key={date}
                  onClick={() => toggle(date)}
                  disabled={past}
                  className={`aspect-square rounded-lg text-sm font-medium transition-colors ${cls} ${past ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  title={past ? '' : `Click to ${status === 'available' ? 'block' : 'open'} this date`}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>

          <p className="mt-4 text-xs text-navy-400">Click a date to block or open it. Reserved dates (booked via corporate desk) cannot be changed.</p>
        </div>

        <div className="space-y-3">
          <div className="card p-5 text-sm">
            <p className="font-semibold text-navy-900">This month</p>
            <p className="mt-2 flex items-center gap-2 text-navy-600"><span className="h-3 w-3 rounded bg-sky-soft-600" /> Reserved: {reservedCount} day(s)</p>
            <p className="mt-1 flex items-center gap-2 text-navy-600"><span className="h-3 w-3 rounded bg-red-500" /> Blocked: {blockedCount} day(s)</p>
            <p className="mt-1 flex items-center gap-2 text-navy-600"><span className="h-3 w-3 rounded bg-emerald-300" /> Open: {daysInMonth - reservedCount - blockedCount} day(s)</p>
          </div>
          <div className="card p-5 text-sm text-navy-600">
            <p className="font-semibold text-navy-900">Upcoming reservations</p>
            {Object.values(days).filter((d) => d.status === 'reserved' && d.date >= todayISO()).slice(0, 6).map((d) => (
              <p key={d.id} className="mt-1.5">{d.date} — reserved{d.note ? ` · ${d.note}` : ''}</p>
            )) || <p className="mt-2 text-navy-400">None</p>}
            {Object.values(days).filter((d) => d.status === 'reserved' && d.date >= todayISO()).length === 0 && (
              <p className="mt-2 text-navy-400">No upcoming reservations.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
