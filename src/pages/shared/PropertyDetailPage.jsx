import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { fetchPropertyById, createBooking, geocodeWithBrowser } from '../../services/properties/propertyService'
import { AmenityChip, StarRating, StatusBadge, SharingTypeLabel, EmptyState } from '../../components/common/UI'
import { Skeleton } from '../../components/common/Skeleton'
import { formatCurrency, formatDate, todayISO, addDays } from '../../utils/format'
import { useAuth } from '../../context/AuthContext'
import { dashboardPathForRole } from '../../utils/roles'
import {
  MapPin, BedDouble, Utensils, Users, CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight, Info,
} from 'lucide-react'

export function calculateColivingPrice(room, bookingType, checkIn, checkOut) {
  if (!room || !checkIn) return 0
  if (bookingType === 'monthly') return room.monthly_rent || 0
  const days = Math.max(1, Math.round((new Date(checkOut || checkIn) - new Date(checkIn)) / 86400000))
  if (bookingType === 'weekly') {
    const weeks = Math.max(1, Math.ceil(days / 7))
    return (room.weekly_price || 0) * weeks
  }
  return (room.daily_price || 0) * days
}

export default function PropertyDetailPage() {
  const { id } = useParams()
  const { user, role } = useAuth()
  const navigate = useNavigate()
  const [property, setProperty] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeImage, setActiveImage] = useState(0)
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [checkIn, setCheckIn] = useState(todayISO())
  const [checkOut, setCheckOut] = useState(addDays(todayISO(), 7))
  const [bookingType, setBookingType] = useState('monthly')
  const [submitting, setSubmitting] = useState(false)
  const [submitMsg, setSubmitMsg] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchPropertyById(id)
      .then((p) => {
        if (!active) return
        setProperty(p)
        const firstAvailable = p?.rooms?.find((r) => r.status !== 'fully_occupied' && r.status !== 'maintenance')
        setSelectedRoom(firstAvailable || p?.rooms?.[0] || null)
        if (p?.category === 'coliving') setBookingType('monthly')
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [id])

  if (loading) return <div className="container-app py-10"><Skeleton className="h-96" /></div>
  if (error || !property) {
    return (
      <div className="container-app py-16">
        <EmptyState icon={MapPin} title="Property not found" description="This listing may have been removed or is not yet approved." />
      </div>
    )
  }

  const images = (property.property_images || []).sort((a, b) => a.sort_order - b.sort_order)
  const isColiving = property.category === 'coliving'
  const estimated = isColiving ? calculateColivingPrice(selectedRoom, bookingType, checkIn, checkOut) : selectedRoom?.monthly_rent || 0

  const submitBooking = async (e) => {
    e.preventDefault()
    setSubmitMsg(null)
    if (!user) {
      navigate('/login', { state: { from: `/property/${id}` } })
      return
    }
    if (role && role !== 'customer') {
      setSubmitMsg({ ok: false, text: 'Bookings can only be made from a customer account.' })
      return
    }
    setSubmitting(true)
    try {
      const booking = {
        property_id: property.id,
        room_id: selectedRoom.id,
        booking_type: isColiving ? bookingType : 'monthly',
        check_in_date: checkIn,
        check_out_date: isColiving ? checkOut : null,
        guests: 1,
        total_price: estimated,
        status: 'pending',
        message: `Booking request for ${selectedRoom.room_number}`,
      }
      await createBooking(booking)
      setSubmitMsg({ ok: true, text: 'Booking request sent! The owner will review it and you will be notified of the decision.' })
    } catch (err) {
      const overlap = err.message?.includes('overlap') || err.code === '23P01'
      setSubmitMsg({
        ok: false,
        text: overlap
          ? 'Those dates overlap an existing reservation for this room. Please pick different dates.'
          : err.message || 'Could not submit the booking request.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container-app py-8">
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-navy-500 hover:text-navy-900">
        <ChevronLeft className="h-4 w-4" /> Back to results
      </button>

      {/* Gallery */}
      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <div className="overflow-hidden rounded-2xl">
          {images[activeImage] ? (
            <img src={images[activeImage].url} alt={property.name} className="h-72 w-full object-cover sm:h-96" />
          ) : (
            <div className="h-72 w-full rounded-2xl bg-navy-100 sm:h-96" />
          )}
        </div>
        <div className="grid grid-cols-3 gap-3 lg:grid-cols-2">
          {images.slice(0, 4).map((img, i) => (
            <button key={img.id} onClick={() => setActiveImage(i)} className="overflow-hidden rounded-xl">
              <img src={img.url} alt="" loading="lazy" className={`h-24 w-full object-cover transition-opacity sm:h-[11.25rem] ${i === activeImage ? 'ring-2 ring-sky-soft-500' : 'opacity-90 hover:opacity-100'}`} />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* LEFT: info */}
        <div className="space-y-8">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">{property.name}</h1>
              <StarRating rating={property.rating} count={property.review_count} />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-navy-500">
              <MapPin className="h-4 w-4" /> {property.area ? `${property.area}, ` : ''}{property.locality ? `${property.locality}, ` : ''}{property.city} {property.pincode}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="badge bg-navy-50 text-navy-700">{isColiving ? 'Co-Living' : property.category === 'mens_pg' ? "Men's PG" : "Women's PG"}</span>
              {property.food_included && <span className="badge bg-emerald-50 text-emerald-700"><Utensils className="h-3 w-3" /> Food included</span>}
              <span className="badge bg-sky-50 text-sky-700"><Users className="h-3 w-3" /> {property.target_audience === 'both' ? 'Students & professionals' : property.target_audience}</span>
            </div>
            <p className="mt-4 leading-relaxed text-navy-600">{property.description}</p>
          </div>

          <section>
            <h2 className="text-lg font-bold text-navy-900">Rooms &amp; Pricing</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {property.rooms?.map((room) => {
                const unavailable = room.status === 'fully_occupied' || room.status === 'maintenance'
                return (
                  <button
                    key={room.id}
                    onClick={() => !unavailable && setSelectedRoom(room)}
                    disabled={unavailable}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      selectedRoom?.id === room.id
                        ? 'border-sky-soft-500 bg-sky-soft-50/60 ring-1 ring-sky-soft-300'
                        : 'border-navy-100 bg-white hover:border-navy-300'
                    } ${unavailable ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-navy-900">Room {room.room_number}</p>
                      <StatusBadge status={room.status} />
                    </div>
                    <div className="mt-2 space-y-1 text-sm text-navy-600">
                      <p className="flex items-center gap-1.5"><BedDouble className="h-3.5 w-3.5" /> <SharingTypeLabel type={room.room_type} /></p>
                      <p>{room.total_beds - room.occupied_beds} of {room.total_beds} beds available</p>
                      {room.has_ac && <p className="text-xs font-medium text-sky-soft-700">AC room</p>}
                    </div>
                    <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <p className="text-lg font-bold text-navy-900">{formatCurrency(room.monthly_rent)}<span className="text-xs font-medium text-navy-500">/mo</span></p>
                      {isColiving && room.daily_price && <p className="text-xs text-navy-500">{formatCurrency(room.daily_price)}/day · {formatCurrency(room.weekly_price)}/wk</p>}
                    </div>
                  </button>
                )
              })}
            </div>
            {selectedRoom && !isColiving && (
              <p className="mt-3 text-sm text-navy-500">
                Security deposit (typical): {formatCurrency((selectedRoom.monthly_rent || 0) * 2)} — refundable, confirmed with the owner.
              </p>
            )}
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-900">Amenities</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {property.amenities?.length
                ? property.amenities.map((a) => <AmenityChip key={a} name={a} />)
                : <p className="text-sm text-navy-500">No amenities listed.</p>}
            </div>
          </section>

          {property.rules && (
            <section>
              <h2 className="text-lg font-bold text-navy-900">Rules &amp; Restrictions</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy-600">{property.rules}</p>
            </section>
          )}

          <section>
            <h2 className="text-lg font-bold text-navy-900">Location</h2>
            {property.latitude && property.longitude ? (
              <div className="mt-3 overflow-hidden rounded-2xl border border-navy-100">
                <iframe
                  title="Property location map"
                  width="100%"
                  height="260"
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${property.longitude - 0.01},${property.latitude - 0.01},${property.longitude + 0.01},${property.latitude + 0.01}&layer=mapnik&marker=${property.latitude},${property.longitude}`}
                />
              </div>
            ) : (
              <p className="mt-2 text-sm text-navy-500">Exact map pin shared after booking confirmation.</p>
            )}
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-900">Reviews</h2>
            {property.reviews?.length ? (
              <div className="mt-4 space-y-4">
                {property.reviews.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-navy-100 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-navy-900">{r.profiles?.full_name || 'Resident'}</p>
                      <StarRating rating={r.rating} />
                    </div>
                    {r.title && <p className="mt-1 text-sm font-medium text-navy-800">{r.title}</p>}
                    <p className="mt-1 text-sm text-navy-600">{r.comment}</p>
                    <p className="mt-1 text-xs text-navy-400">{formatDate(r.created_at)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-navy-500">No reviews yet for this property.</p>
            )}
          </section>
        </div>

        {/* RIGHT: booking box */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <form onSubmit={submitBooking} className="card space-y-4 p-6">
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-bold text-navy-900">{formatCurrency(estimated)}</p>
              <span className="text-xs text-navy-500">{isColiving ? (bookingType === 'daily' ? 'per day' : bookingType === 'weekly' ? 'per week' : 'per month') : 'per month'}</span>
            </div>
            <p className="text-sm text-navy-500">Selected: Room {selectedRoom?.room_number} · <SharingTypeLabel type={selectedRoom?.room_type} /></p>

            {isColiving && (
              <div>
                <label className="label">Booking type</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {['daily', 'weekly', 'monthly'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setBookingType(t)}
                      className={`rounded-xl border px-2 py-2 text-xs font-semibold capitalize transition-colors ${
                        bookingType === t ? 'border-sky-soft-500 bg-sky-soft-50 text-sky-soft-700' : 'border-navy-200 text-navy-600 hover:border-navy-300'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="label">Check-in date</label>
              <input type="date" required min={todayISO()} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="input" />
            </div>
            {isColiving && (
              <div>
                <label className="label">Check-out date</label>
                <input type="date" required min={addDays(checkIn, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="input" />
              </div>
            )}

            {isColiving && (
              <div className="rounded-xl bg-navy-50 px-4 py-3 text-sm text-navy-700">
                <p className="flex justify-between"><span>Duration</span><span>{Math.max(1, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000))} night(s)</span></p>
                <p className="mt-1 flex justify-between font-semibold"><span>Total</span><span>{formatCurrency(estimated)}</span></p>
              </div>
            )}

            <button type="submit" disabled={submitting || !selectedRoom || selectedRoom.status === 'fully_occupied' || selectedRoom.status === 'maintenance'} className="btn-primary w-full !py-3">
              <CalendarCheck className="h-4 w-4" /> {submitting ? 'Sending…' : 'Request Booking'}
            </button>

            {!user && <p className="text-center text-xs text-navy-500">You will be asked to log in first.</p>}
            {submitMsg && (
              <p className={`rounded-xl px-3 py-2.5 text-sm ${submitMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {submitMsg.text}
                {submitMsg.ok && <Link to="/dashboard/bookings" className="ml-1 font-semibold underline">View in My Bookings</Link>}
              </p>
            )}
            <p className="flex items-start gap-1.5 text-xs text-navy-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              This sends a request — the owner reviews and approves it. Nothing is charged online.
            </p>
          </form>

          <div className="card mt-4 p-6">
            <h3 className="text-sm font-bold text-navy-900">Listed by</h3>
            <p className="mt-1 text-sm text-navy-600">Verified owner via StayNest</p>
            <p className="mt-1 text-xs text-navy-400">Owner contact details are shared after your booking is approved.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
