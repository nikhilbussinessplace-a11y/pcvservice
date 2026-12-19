import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchProperties } from '../../services/properties/propertyService'
import PropertyCard from '../../components/cards/PropertyCard'
import LocationSearchBar from '../../components/forms/LocationSearchBar'
import FilterPanel from '../../components/forms/FilterPanel'
import { EmptyState, SectionHeading } from '../../components/common/UI'
import { Skeleton } from '../../components/common/Skeleton'
import { Building2 } from 'lucide-react'

// Shared discovery page for men's PG, women's PG and co-living.
export default function DiscoveryPage({ category, title, subtitle, showColiving = false }) {
  const [params] = useSearchParams()
  const [search, setSearch] = useState(params.get('city') || '')
  const [filters, setFilters] = useState({})
  const [properties, setProperties] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setProperties(null)
    setError('')
    const effective = { ...filters }
    if (showColiving && effective.bookingType) effective.availableOnly = effective.availableOnly
    fetchProperties({ category, filters: effective, search: search.startsWith('near:') ? '' : search })
      .then((rows) => {
        if (!active) return
        let out = rows
        if (search.startsWith('near:')) {
          const [lat, lng] = search.slice(5).split(',').map(Number)
          out = [...(rows || [])].sort((a, b) => {
            const da = a.latitude ? Math.hypot(a.latitude - lat, a.longitude - lng) : 99
            const db = b.latitude ? Math.hypot(b.latitude - lat, b.longitude - lng) : 99
            return da - db
          })
        }
        setProperties(out)
      })
      .catch((e) => active && setError(e.message))
    return () => { active = false }
  }, [category, search, filters, showColiving])

  const heading = useMemo(() => ({ title, subtitle }), [title, subtitle])

  return (
    <div className="container-app py-8">
      <SectionHeading title={heading.title} subtitle={heading.subtitle} />

      <div className="mb-6">
        <LocationSearchBar initialCity={search} onSearch={setSearch} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div>
          <FilterPanel filters={filters} onChange={setFilters} showColiving={showColiving} />
        </div>

        <div>
          {error && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              Something went wrong loading listings. Please try again.
            </div>
          )}

          {properties === null ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-80" />)}
            </div>
          ) : properties.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No properties match your search"
              description="Try clearing some filters or searching a different city, area or pincode."
            />
          ) : (
            <>
              <p className="mb-4 text-sm text-navy-500">{properties.length} propert{properties.length > 1 ? 'ies' : 'y'} found</p>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {properties.map((p) => <PropertyCard key={p.id} property={p} />)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
