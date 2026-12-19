import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'

const SHARING = [
  { value: 'single', label: 'Single' },
  { value: 'double', label: 'Double' },
  { value: 'triple', label: 'Triple' },
  { value: 'quad', label: 'Four sharing' },
]

const AMENITIES = ['Wi-Fi', 'AC', 'Laundry', 'Parking', 'Furnished', 'Food Included', 'Power Backup', 'CCTV Security', 'Housekeeping']

export default function FilterPanel({ filters, onChange, showColiving = false }) {
  const [open, setOpen] = useState(false)

  const set = (patch) => onChange({ ...filters, ...patch })

  const toggleInList = (list, value) => {
    const has = list.includes(value)
    return has ? list.filter((v) => v !== value) : [...list, value]
  }

  const body = (
    <div className="space-y-6">
      <div>
        <label className="label">Monthly budget (max ₹{filters.maxBudget || 'Any'})</label>
        <input
          type="range"
          min="3000"
          max="50000"
          step="500"
          value={filters.maxBudget || 50000}
          onChange={(e) => set({ maxBudget: Number(e.target.value) === 50000 ? null : Number(e.target.value) })}
          className="w-full accent-sky-soft-600"
        />
        <div className="flex justify-between text-xs text-navy-400"><span>₹3,000</span><span>₹50,000</span></div>
      </div>

      <div>
        <p className="label">Room sharing</p>
        <div className="flex flex-wrap gap-1.5">
          {SHARING.map((s) => (
            <button
              key={s.value}
              onClick={() => set({ sharingTypes: toggleInList(filters.sharingTypes || [], s.value) })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                filters.sharingTypes?.includes(s.value)
                  ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700'
                  : 'border-navy-200 text-navy-600 hover:border-navy-300'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">AC preference</p>
        <div className="flex gap-1.5">
          {[
            { v: null, l: 'Any' },
            { v: 'ac', l: 'AC' },
            { v: 'non_ac', l: 'Non-AC' },
          ].map((o) => (
            <button
              key={o.l}
              onClick={() => set({ ac: o.v })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                filters.ac === o.v ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600 hover:border-navy-300'
              }`}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">Food</p>
        <div className="flex gap-1.5">
          {[
            { v: null, l: 'Any' },
            { v: true, l: 'Food included' },
            { v: false, l: 'Without food' },
          ].map((o) => (
            <button
              key={o.l}
              onClick={() => set({ foodIncluded: o.v })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                filters.foodIncluded === o.v ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600 hover:border-navy-300'
              }`}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">Suited for</p>
        <div className="flex gap-1.5">
          {[
            { v: 'all', l: 'Everyone' },
            { v: 'students', l: 'Students' },
            { v: 'professionals', l: 'Working professionals' },
          ].map((o) => (
            <button
              key={o.v}
              onClick={() => set({ audience: o.v })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                (filters.audience || 'all') === o.v ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600 hover:border-navy-300'
              }`}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">Amenities</p>
        <div className="flex flex-wrap gap-1.5">
          {AMENITIES.map((a) => (
            <button
              key={a}
              onClick={() => set({ amenities: toggleInList(filters.amenities || [], a) })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                filters.amenities?.includes(a)
                  ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700'
                  : 'border-navy-200 text-navy-600 hover:border-navy-300'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {showColiving && (
        <div>
          <p className="label">Booking duration</p>
          <div className="flex gap-1.5">
            {[
              { v: 'daily', l: 'Daily' },
              { v: 'weekly', l: 'Weekly' },
              { v: 'monthly', l: 'Monthly' },
            ].map((o) => (
              <button
                key={o.v}
                onClick={() => set({ bookingType: (filters.bookingType === o.v ? null : o.v) })}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  filters.bookingType === o.v ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600 hover:border-navy-300'
                }`}
              >
                {o.l}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="flex cursor-pointer items-center gap-2 text-sm text-navy-700">
        <input
          type="checkbox"
          checked={!!filters.availableOnly}
          onChange={(e) => set({ availableOnly: e.target.checked })}
          className="h-4 w-4 rounded border-navy-300 accent-sky-soft-600"
        />
        Show only properties with available beds
      </label>
    </div>
  )

  return (
    <>
      <button onClick={() => setOpen((o) => !o)} className="btn-secondary w-full lg:hidden">
        <SlidersHorizontal className="h-4 w-4" /> Filters
      </button>

      <aside className={`card sticky top-20 p-5 ${open ? 'block' : 'hidden'} lg:block`}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">Filters</h3>
          <button onClick={() => onChange({})} className="text-xs font-medium text-sky-soft-700 hover:underline">Clear all</button>
        </div>
        {body}
      </aside>
    </>
  )
}
