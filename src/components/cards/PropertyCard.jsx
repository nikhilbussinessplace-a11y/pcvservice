import { Link } from 'react-router-dom'
import { MapPin, Star, BedDouble, Utensils, UtensilsCrossed, ArrowRight, Building2 } from 'lucide-react'
import { formatCurrency } from '../../utils/format'
import { SharingTypeLabel } from '../common/UI'

export function PropertyCard({ property }) {
  const image = property.property_images?.sort((a, b) => a.sort_order - b.sort_order)[0]?.url
  const roomTypes = [...new Set((property.rooms || []).map((r) => r.room_type))]

  return (
    <Link
      to={`/property/${property.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      <div className="relative overflow-hidden">
        {image ? (
          <img src={image} alt={property.name} loading="lazy" className="h-52 w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
        ) : (
          <div className="flex h-52 w-full items-center justify-center bg-navy-50">
            <Building2 className="h-10 w-10 text-navy-200" />
          </div>
        )}
        {property.is_featured && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-navy-800 shadow-sm">Featured</span>
        )}
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-navy-800 shadow-sm">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {Number(property.rating || 0).toFixed(1)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-base font-semibold text-navy-900">{property.name}</h3>
        </div>
        <p className="flex items-center gap-1.5 text-sm text-navy-500">
          <MapPin className="h-3.5 w-3.5" /> {property.area ? `${property.area}, ` : ''}{property.city}
        </p>

        <div className="flex flex-wrap gap-1.5 text-xs text-navy-600">
          {roomTypes.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2 py-0.5">
              <BedDouble className="h-3 w-3" /> {roomTypes.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(', ')}
            </span>
          )}
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${property.food_included ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
            {property.food_included ? <Utensils className="h-3 w-3" /> : <UtensilsCrossed className="h-3 w-3" />}
            {property.food_included ? 'Food included' : 'No food'}
          </span>
          {property.category !== 'coliving' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2 py-0.5">
              {property.available_beds} beds free
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between pt-2">
          <div>
            <p className="text-lg font-bold text-navy-900">
              {formatCurrency(property.min_price)}
              <span className="text-xs font-medium text-navy-500">{property.category === 'coliving' ? '/day onwards' : '/mo onwards'}</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-sky-soft-700 group-hover:gap-2 transition-all">
            View Details <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  )
}

export default PropertyCard
