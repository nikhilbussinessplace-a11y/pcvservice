import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MapPin, LocateFixed, Search, X } from 'lucide-react'
import { geocodeWithBrowser } from '../../services/properties/propertyService'

const CITY_SUGGESTIONS = ['Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Gurugram', 'Chennai', 'Delhi']

// Shared location search bar: browser geolocation with manual entry fallback.
export default function LocationSearchBar({ initialCity = '', onSearch }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [value, setValue] = useState(initialCity || params.get('city') || '')
  const [geoError, setGeoError] = useState('')
  const [locating, setLocating] = useState(false)

  const runSearch = (city) => {
    setValue(city)
    onSearch?.(city)
    navigate(`?city=${encodeURIComponent(city)}`, { replace: true })
  }

  const useCurrentLocation = async () => {
    setGeoError('')
    setLocating(true)
    try {
      const { lat, lng } = await geocodeWithBrowser()
      // Reverse geocoding is not available offline; use coords as the search
      // term so the parent can rank by distance when lat/lng exist on rows.
      runSearch(`near:${lat.toFixed(4)},${lng.toFixed(4)}`)
    } catch (err) {
      setGeoError(
        err.code === 1
          ? 'Location permission was denied. Enter your city or pincode manually below.'
          : 'Could not detect your location. Please enter it manually.'
      )
    } finally {
      setLocating(false)
    }
  }

  return (
    <div className="w-full">
      <form
        onSubmit={(e) => { e.preventDefault(); runSearch(value) }}
        className="flex flex-col gap-2 rounded-2xl border border-navy-100 bg-white p-2 shadow-card sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2 px-2">
          <MapPin className="h-4.5 w-4.5 shrink-0 text-navy-400" style={{ width: 18, height: 18 }} />
          <input
            value={value.replace(/^near:[^,]+,[^,]+/, 'Nearby (current location)')}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Enter city, area, locality or pincode"
            className="w-full bg-transparent py-2.5 text-sm text-navy-900 placeholder-navy-300 focus:outline-none"
          />
          {value && (
            <button type="button" onClick={() => { setValue(''); onSearch?.('') }} className="rounded p-1 text-navy-300 hover:text-navy-600">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button type="button" onClick={useCurrentLocation} disabled={locating} className="btn-soft !py-2 sm:!px-3">
          <LocateFixed className="h-4 w-4" /> {locating ? 'Locating…' : 'Use my location'}
        </button>
        <button type="submit" className="btn-primary !py-2">
          <Search className="h-4 w-4" /> Search
        </button>
      </form>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-navy-400">Popular:</span>
        {CITY_SUGGESTIONS.map((c) => (
          <button
            key={c}
            onClick={() => runSearch(c)}
            className="rounded-full border border-navy-100 bg-white px-2.5 py-1 text-xs text-navy-600 transition-colors hover:border-sky-soft-300 hover:text-sky-soft-700"
          >
            {c}
          </button>
        ))}
      </div>

      {geoError && <p className="mt-2 text-xs text-amber-600">{geoError}</p>}
    </div>
  )
}
