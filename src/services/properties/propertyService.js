import { supabase } from '../supabase/client'

export async function fetchProperties({ category, filters = {}, search = '' } = {}) {
  let query = supabase
    .from('properties')
    .select(`
      id, name, description, category, city, area, locality, pincode, latitude, longitude,
      amenities, food_included, target_audience, min_price, approval_status, is_featured,
      rating, review_count, available_beds, total_beds, created_at,
      property_images ( id, url, sort_order ),
      rooms ( id, room_number, room_type, sharing_capacity, total_beds, occupied_beds, monthly_rent, daily_price, weekly_price, has_ac, status )
    `)
    .eq('approval_status', 'approved')
    .order('is_featured', { ascending: false })

  if (category) query = query.eq('category', category)
  if (search) {
    query = query.or(`city.ilike.%${search}%,area.ilike.%${search}%,locality.ilike.%${search}%,pincode.ilike.%${search}%`)
  }
  if (filters.maxBudget) query = query.lte('min_price', Number(filters.maxBudget))
  if (filters.minBudget) query = query.gte('min_price', Number(filters.minBudget))
  if (filters.foodIncluded === true) query = query.eq('food_included', true)
  if (filters.foodExcluded === true) query = query.eq('food_included', false)
  if (filters.audience && filters.audience !== 'all') query = query.in('target_audience', [filters.audience, 'both'])
  if (filters.city) query = query.ilike('city', `%${filters.city}%`)
  if (filters.availableOnly) query = query.gt('available_beds', 0)

  const { data, error } = await query
  if (error) throw error

  let rows = data || []
  if (filters.amenities?.length) {
    rows = rows.filter((p) => filters.amenities.every((a) => p.amenities?.includes(a)))
  }
  if (filters.sharingTypes?.length) {
    const map = { single: 1, double: 2, triple: 3, quad: 4 }
    rows = rows.filter((p) =>
      p.rooms?.some((r) => filters.sharingTypes.includes(r.room_type) || filters.sharingTypes.includes(String(map[r.room_type])))
    )
  }
  if (filters.ac === 'ac') rows = rows.filter((p) => p.rooms?.some((r) => r.has_ac) || p.amenities?.includes('AC'))
  if (filters.ac === 'non_ac') rows = rows.filter((p) => !p.amenities?.includes('AC'))
  return rows
}

export async function fetchPropertyById(id) {
  const { data, error } = await supabase
    .from('properties')
    .select(`
      id, name, description, category, city, area, locality, pincode, full_address, latitude, longitude,
      amenities, rules, food_included, target_audience, min_price, approval_status, rating, review_count,
      available_beds, total_beds, created_at,
      property_images ( id, url, room_id, sort_order ),
      rooms ( id, room_number, room_type, sharing_capacity, total_beds, occupied_beds, monthly_rent, daily_price, weekly_price, has_ac, status, description,
        property_images ( id, url ) ),
      reviews ( id, user_id, rating, title, comment, created_at )
    `)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) return data
  // reviews.user_id references auth.users, not profiles — fetch names separately
  const reviewerIds = [...new Set((data.reviews || []).map((r) => r.user_id).filter(Boolean))]
  const { data: reviewers } = reviewerIds.length
    ? await supabase.from('profiles').select('id, full_name').in('id', reviewerIds)
    : { data: [] }
  const nameById = Object.fromEntries((reviewers || []).map((p) => [p.id, p.full_name]))
  return {
    ...data,
    reviews: (data.reviews || []).map((r) => ({ ...r, profiles: { full_name: nameById[r.user_id] || 'Resident' } })),
  }
}

export async function fetchFeatured({ category, limit = 4 } = {}) {
  let query = supabase
    .from('properties')
    .select(`
      id, name, city, area, locality, category, min_price, rating, review_count, available_beds, amenities, food_included,
      property_images ( id, url, sort_order )
    `)
    .eq('approval_status', 'approved')
    .order('rating', { ascending: false })
    .limit(limit)
  if (category) query = query.eq('category', category)
  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function fetchCities() {
  const { data, error } = await supabase
    .from('properties')
    .select('city')
    .eq('approval_status', 'approved')
  if (error) throw error
  const counts = {}
  for (const row of data || []) counts[row.city] = (counts[row.city] || 0) + 1
  return Object.entries(counts).map(([city, count]) => ({ city, count })).sort((a, b) => b.count - a.count)
}

export async function createBooking(booking) {
  const { data, error } = await supabase
    .from('bookings')
    .insert(booking)
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function fetchMyBookings() {
  const { data, error } = await supabase
    .from('bookings')
    .select(`
      id, booking_type, check_in_date, check_out_date, guests, total_price, status, message, owner_note, created_at,
      property:properties ( id, name, city, area, category ),
      room:rooms ( id, room_number, room_type, monthly_rent, daily_price, weekly_price )
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function cancelBooking(id) {
  const { error } = await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', id)
  if (error) throw error
}

export async function toggleSavedProperty(propertyId, saved) {
  if (saved) {
    const { error } = await supabase
      .from('saved_properties')
      .delete()
      .eq('property_id', propertyId)
    if (error) throw error
    return false
  }
  const { error } = await supabase
    .from('saved_properties')
    .insert({ property_id: propertyId })
  if (error) throw error
  return true
}

export async function fetchSavedProperties() {
  const { data, error } = await supabase
    .from('saved_properties')
    .select(`
      id, property_id,
      property:properties ( id, name, city, area, category, min_price, rating, property_images ( url ) )
    `)
  if (error) throw error
  return data || []
}

export async function submitReview({ propertyId, rating, title, comment }) {
  // upsert on the (property_id, user_id) unique constraint so a second
  // review updates the first instead of crashing
  const { error } = await supabase
    .from('reviews')
    .upsert({ property_id: propertyId, rating, title, comment }, { onConflict: 'property_id,user_id' })
  if (error) throw error
}

export async function geocodeWithBrowser() {
  if (!navigator.geolocation) throw new Error('Geolocation is not supported by this browser')
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: 10000 },
    )
  })
}
