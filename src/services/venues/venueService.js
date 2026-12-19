import { supabase } from '../supabase/client'

export async function fetchVenues({ city, participants, startDate, endDate, requirements = [] } = {}) {
  let query = supabase
    .from('training_venues')
    .select(`
      id, public_label, city, locality, description, capacity, seating_arrangements,
      facilities, per_day_price, additional_services, cancellation_policy, photos, created_at
    `)
    .eq('verification_status', 'approved')
    .order('per_day_price', { ascending: true })

  if (city) query = query.ilike('city', `%${city}%`)
  if (participants) query = query.gte('capacity', Number(participants))
  if (requirements.length) query = query.contains('facilities', requirements)

  const { data, error } = await query
  if (error) throw error

  let rows = data || []
  if (startDate && endDate) {
    const ids = rows.map((r) => r.id)
    if (ids.length) {
      const { data: busy } = await supabase
        .from('venue_availability')
        .select('venue_id, date, status')
        .in('venue_id', ids)
        .in('date', dateRange(startDate, endDate))
        .neq('status', 'available')
      const blocked = new Set((busy || []).map((b) => b.venue_id))
      rows = rows.filter((r) => !blocked.has(r.id))
    }
  }
  return rows
}

function dateRange(start, end) {
  const out = []
  const d = new Date(start)
  const until = new Date(end)
  while (d <= until && out.length < 90) {
    out.push(d.toISOString().slice(0, 10))
    d.setDate(d.getDate() + 1)
  }
  return out
}

export async function fetchVenueById(id) {
  const { data, error } = await supabase
    .from('training_venues')
    .select(`
      id, public_label, city, locality, description, capacity, seating_arrangements,
      facilities, per_day_price, additional_services, cancellation_policy, photos, created_at
    `)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function createInquiry(inquiry) {
  const { data, error } = await supabase
    .from('venue_inquiries')
    .insert(inquiry)
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function fetchMyInquiries() {
  const { data, error } = await supabase
    .from('venue_inquiries')
    .select(`
      id, company_name, contact_person, company_email, phone_number, city, participants,
      start_date, end_date, requirements, notes, status, assigned_label, created_at,
      venue:training_venues ( id, public_label, city, capacity, per_day_price ),
      quotations ( id, total_amount, status, payment_status, advance_paid, remaining_amount, valid_until, notes,
        quotation_items ( id, description, quantity, unit_price, amount ) ),
      inquiry_events ( id, event_type, message, created_at )
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function fetchAllInquiries() {
  const { data, error } = await supabase
    .from('venue_inquiries')
    .select(`
      id, company_name, contact_person, company_email, phone_number, city, participants,
      start_date, end_date, requirements, notes, status, admin_notes, assigned_label, venue_id, user_id, created_at,
      venue:training_venues ( id, public_label, city, capacity, per_day_price ),
      quotations ( id, total_amount, status, payment_status, advance_paid, remaining_amount, valid_until, notes,
        quotation_items ( id, description, quantity, unit_price, amount ) )
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function updateInquiry(id, updates) {
  const { data, error } = await supabase
    .from('venue_inquiries')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function createQuotation(quotation, items) {
  const { data: q, error } = await supabase
    .from('quotations')
    .insert(quotation)
    .select()
    .maybeSingle()
  if (error) throw error
  if (items?.length) {
    const withQ = items.map((it) => ({ ...it, quotation_id: q.id }))
    const { error: itemErr } = await supabase.from('quotation_items').insert(withQ)
    if (itemErr) throw itemErr
  }
  return q
}

export async function updateQuotation(id, updates) {
  const { error } = await supabase.from('quotations').update(updates).eq('id', id)
  if (error) throw error
}

export async function acceptQuotation(quotationId) {
  const { error } = await supabase.from('quotations').update({ status: 'accepted' }).eq('id', quotationId)
  if (error) throw error
}

export async function fetchConfirmedVenueDetails(inquiryId) {
  const { data, error } = await supabase.rpc('get_confirmed_venue_details', { p_inquiry_id: inquiryId })
  if (error) throw error
  return data?.[0] || null
}

export async function fetchVenueAvailability(venueId) {
  const { data, error } = await supabase
    .from('venue_availability')
    .select('*')
    .eq('venue_id', venueId)
    .order('date', { ascending: true })
  if (error) throw error
  return data || []
}

export async function setVenueDayStatus(venueId, date, status, priceOverride = null) {
  const { error } = await supabase
    .from('venue_availability')
    .upsert({ venue_id: venueId, date, status, price_override: priceOverride }, { onConflict: 'venue_id,date' })
  if (error) throw error
}
