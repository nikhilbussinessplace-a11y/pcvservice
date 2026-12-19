import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchSavedProperties, toggleSavedProperty } from '../../services/properties/propertyService'
import { EmptyState } from '../../components/common/UI'
import { formatCurrency } from '../../utils/format'
import { Heart, Building2 } from 'lucide-react'

export default function SavedProperties() {
  const [saved, setSaved] = useState(null)

  const load = () => fetchSavedProperties().then(setSaved).catch(() => setSaved([]))
  useEffect(() => { load() }, [])

  if (saved === null) return <p className="text-sm text-navy-500">Loading saved properties…</p>

  const remove = async (propertyId) => {
    await toggleSavedProperty(propertyId, true)
    load()
  }

  return saved.length === 0 ? (
    <EmptyState
      icon={Heart}
      title="No saved properties"
      description="Tap the heart on any listing to keep it here for later."
      action={<Link to="/explore" className="btn-primary">Explore Properties</Link>}
    />
  ) : (
    <div className="grid gap-4 sm:grid-cols-2">
      {saved.map((s) => (
        <div key={s.id} className="card overflow-hidden">
          {s.property?.property_images?.[0]?.url && (
            <img src={s.property.property_images[0].url} alt="" className="h-40 w-full object-cover" />
          )}
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link to={`/property/${s.property?.id}`} className="font-semibold text-navy-900 hover:underline">{s.property?.name}</Link>
                <p className="text-sm text-navy-500">{s.property?.area ? `${s.property.area}, ` : ''}{s.property?.city}</p>
              </div>
              <button onClick={() => remove(s.property_id)} className="rounded-full p-1.5 text-red-500 hover:bg-red-50" title="Remove">
                <Heart className="h-4 w-4 fill-red-500" />
              </button>
            </div>
            <p className="mt-2 font-bold text-navy-900">{formatCurrency(s.property?.min_price)}<span className="text-xs font-medium text-navy-500"> onwards</span></p>
          </div>
        </div>
      ))}
    </div>
  )
}
