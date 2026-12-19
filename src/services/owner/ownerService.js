import { supabase } from '../supabase/client'

export async function ensureOwnerRecord(businessName) {
  const { data: existing } = await supabase
    .from('owners')
    .select('id')
    .maybeSingle()
  if (existing) return existing.id
  const { data, error } = await supabase
    .from('owners')
    .insert({ business_name: businessName || 'My Properties' })
    .select('id')
    .maybeSingle()
  if (error) throw error
  return data.id
}

export async function fetchMyProperties() {
  const { data, error } = await supabase
    .from('properties')
    .select(`
      id, name, category, city, area, locality, pincode, description, full_address, rules,
      amenities, food_included, target_audience, min_price, approval_status, rejection_reason,
      is_featured, rating, review_count, available_beds, total_beds, created_at,
      property_images ( id, url, room_id ),
      rooms ( id, room_number, room_type, sharing_capacity, total_beds, occupied_beds, monthly_rent, daily_price, weekly_price, has_ac, status )
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function upsertProperty(values) {
  const { data, error } = await supabase
    .from('properties')
    .upsert(values)
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function deleteProperty(id) {
  const { error } = await supabase.from('properties').delete().eq('id', id)
  if (error) throw error
}

export async function submitForApproval(id) {
  const { error } = await supabase.from('properties').update({ approval_status: 'pending', rejection_reason: null }).eq('id', id)
  if (error) throw error
}

export async function upsertRoom(values) {
  const { data, error } = await supabase
    .from('rooms')
    .upsert(values)
    .select()
    .maybeSingle()
  if (error) throw error

  // Ensure one bed row per bed exists so occupancy stays accurate
  const { data: beds } = await supabase.from('beds').select('id').eq('room_id', data.id)
  const have = beds?.length || 0
  if (data.total_beds > have) {
    const rows = Array.from({ length: data.total_beds - have }, (_, i) => ({ room_id: data.id, bed_label: `Bed ${have + i + 1}`, is_occupied: false }))
    await supabase.from('beds').insert(rows)
  }
  return data
}

export async function deleteRoom(id) {
  const { error } = await supabase.from('rooms').delete().eq('id', id)
  if (error) throw error
}

export async function setRoomStatus(id, status) {
  const { error } = await supabase.from('rooms').update({ status }).eq('id', id)
  if (error) throw error
}

export async function fetchPropertyBookings() {
  const { data, error } = await supabase
    .from('bookings')
    .select(`
      id, user_id, booking_type, check_in_date, check_out_date, guests, total_price, status, message, owner_note, created_at,
      property:properties ( id, name, category ),
      room:rooms ( id, room_number, room_type )
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  const rows = data || []
  // bookings.user_id references auth.users, not profiles, so fetch profiles separately
  const ids = [...new Set(rows.map((b) => b.user_id).filter(Boolean))]
  const { data: customers } = ids.length
    ? await supabase.from('profiles').select('id, full_name, phone, company_name').in('id', ids)
    : { data: [] }
  const byId = Object.fromEntries((customers || []).map((c) => [c.id, c]))
  return rows.map((b) => ({ ...b, customer: byId[b.user_id] || null }))
}

export async function respondToBooking(id, status, ownerNote = '') {
  const { error } = await supabase.from('bookings').update({ status, owner_note: ownerNote }).eq('id', id)
  if (error) throw error
}

export async function fetchMyTenants() {
  const { data, error } = await supabase
    .from('tenants')
    .select(`
      id, full_name, phone, email, check_in_date, check_out_date, monthly_rent, security_deposit,
      next_due_date, status, property_id, room_id, bed_id, user_id,
      property:properties ( id, name ),
      room:rooms ( id, room_number )
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function upsertTenant(values) {
  const { data, error } = await supabase.from('tenants').upsert(values).select().maybeSingle()
  if (error) throw error
  if (values.bed_id) {
    await supabase.from('beds').update({ is_occupied: true }).eq('id', values.bed_id)
  }
  return data
}

export async function checkOutTenant(id, bedId) {
  const { error } = await supabase
    .from('tenants')
    .update({ status: 'checked_out', check_out_date: new Date().toISOString().slice(0, 10) })
    .eq('id', id)
  if (error) throw error
  if (bedId) {
    await supabase.from('beds').update({ is_occupied: false }).eq('id', bedId)
  }
}

export async function fetchRentRecords() {
  const { data, error } = await supabase
    .from('rent_records')
    .select(`
      id, amount, due_date, paid_date, status, payment_method, notes,
      tenant:tenants ( id, full_name, room:rooms ( room_number ) ),
      property:properties ( id, name )
    `)
    .order('due_date', { ascending: false })
  if (error) throw error
  return data || []
}

export async function recordRentPayment(recordId, { paidDate, method }) {
  const { error } = await supabase
    .from('rent_records')
    .update({ status: 'paid', paid_date: paidDate, payment_method: method })
    .eq('id', recordId)
  if (error) throw error
}

export async function addRentRecord(values) {
  const { error } = await supabase.from('rent_records').insert(values)
  if (error) throw error
}

export async function uploadPropertyImage(file, propertyId) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const ext = file.name.split('.').pop()
  const path = `${user.id}/${propertyId}-${Date.now()}.${ext}`
  const { error } = await supabase.storage
    .from('property-images')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) throw error
  const { data } = supabase.storage.from('property-images').getPublicUrl(path)
  return data.publicUrl
}

export async function uploadVenueImage(file, venueId) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const ext = file.name.split('.').pop()
  const path = `${user.id}/${venueId}-${Date.now()}.${ext}`
  const { error } = await supabase.storage
    .from('venue-images')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) throw error
  const { data } = supabase.storage.from('venue-images').getPublicUrl(path)
  return data.publicUrl
}

export async function ensureHotelPartnerRecord(businessName) {
  const { data: existing } = await supabase
    .from('hotel_partners')
    .select('id')
    .maybeSingle()
  if (existing) return existing.id
  const { data, error } = await supabase
    .from('hotel_partners')
    .insert({ business_name: businessName || 'My Venue' })
    .select('id')
    .maybeSingle()
  if (error) throw error
  return data.id
}

export async function fetchPartnerVenues() {
  // Full venue rows (private fields included) only for the caller's own venues
  // or corporate desk roles — enforced server-side.
  const { data, error } = await supabase.rpc('get_my_venue_details').order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function upsertVenue(values) {
  // No .select() here: the returning clause needs read access to every
  // column, and private venue columns are restricted. Callers reload via
  // fetchPartnerVenues() after saving.
  const { error } = await supabase.from('training_venues').upsert(values)
  if (error) throw error
  return null
}
