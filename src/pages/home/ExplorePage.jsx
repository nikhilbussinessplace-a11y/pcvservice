import { useNavigate, useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { fetchProperties } from '../../services/properties/propertyService'
import PropertyCard from '../../components/cards/PropertyCard'
import LocationSearchBar from '../../components/forms/LocationSearchBar'
import { EmptyState, SectionHeading } from '../../components/common/UI'
import { Skeleton } from '../../components/common/Skeleton'
import { Building2 } from 'lucide-react'

export default function ExplorePage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [search, setSearch] = useState(params.get('city') || '')
  const [properties, setProperties] = useState(null)

  useEffect(() => {
    let active = true
    setProperties(null)
    fetchProperties({ search: search.startsWith('near:') ? '' : search })
      .then((rows) => {
        if (!active) return
        let out = rows || []
        if (search.startsWith('near:')) {
          const [lat, lng] = search.slice(5).split(',').map(Number)
          out = [...out].sort((a, b) => {
            const da = a.latitude ? Math.hypot(a.latitude - lat, a.longitude - lng) : 99
            const db = b.latitude ? Math.hypot(b.latitude - lat, b.longitude - lng) : 99
            return da - db
          })
        }
        setProperties(out)
      })
      .catch(() => active && setProperties([]))
    return () => { active = false }
  }, [search])

  const tabs = [
    { label: 'All', value: null },
    { label: "Men's PG", value: 'mens_pg' },
    { label: "Women's PG", value: 'womens_pg' },
    { label: 'Co-Living', value: 'coliving' },
  ]
  const [tab, setTab] = useState(null)

  const visible = useMemo(() => (tab ? (properties || []).filter((p) => p.category === tab) : properties), [properties, tab])

  return (
    <div className="container-app py-8">
      <SectionHeading title="Explore All Stays" subtitle="Browse every verified PG and co-living space on StayNest." />
      <div className="mb-6">
        <LocationSearchBar initialCity={search} onSearch={setSearch} />
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.label}
            onClick={() => setTab(t.value)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.value ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {visible === null ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-80" />)}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState icon={Building2} title="Nothing found yet" description="Try another city or clear the search to see everything." />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      )}

      <div className="mt-10 rounded-2xl border border-navy-100 bg-white p-6 text-center shadow-card">
        <h3 className="text-lg font-semibold text-navy-900">Looking for corporate training venues?</h3>
        <p className="mt-1 text-sm text-navy-500">Training venues follow a separate managed booking process with our corporate desk.</p>
        <button onClick={() => navigate('/training-venues')} className="btn-primary mt-4">Go to Training Venues</button>
      </div>
    </div>
  )
}
