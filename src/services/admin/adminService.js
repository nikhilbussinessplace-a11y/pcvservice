import { supabase } from '../supabase/client'

export async function fetchAdminProperties(category) {
  let query = supabase
    .from('properties')
    .select(`
      id, name, category, city, area, approval_status, rejection_reason, rating, review_count,
      available_beds, total_beds, min_price, created_at, full_address,
      owner:owners ( id, business_name, contact_email, contact_phone, user_id ),
      property_images ( id, url )
    `)
    .order('created_at', { ascending: false })
  if (category) query = query.eq('category', category)
  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function setPropertyApproval(id, status, reason = '') {
  const { error } = await supabase
    .from('properties')
    .update({ approval_status: status, rejection_reason: reason })
    .eq('id', id)
  if (error) throw error
}

export async function fetchAllBookings(category) {
  const query = supabase
    .from('bookings')
    .select(`
      id, user_id, booking_type, check_in_date, check_out_date, guests, total_price, status, message, created_at,
      property:properties ( id, name, category, city )
    `)
    .order('created_at', { ascending: false })
  const { data, error } = await query
  if (error) throw error
  const rows = data || []
  // bookings.user_id points at auth.users, not profiles, so we fetch customer
  // names separately and stitch them in.
  const ids = [...new Set(rows.map((b) => b.user_id).filter(Boolean))]
  const { data: customers } = ids.length
    ? await supabase.from('profiles').select('id, full_name, phone').in('id', ids)
    : { data: [] }
  const byId = Object.fromEntries((customers || []).map((c) => [c.id, c]))
  const merged = rows.map((b) => ({ ...b, customer: byId[b.user_id] || null }))
  if (category) return merged.filter((b) => b.property?.category === category)
  return merged
}

export async function fetchAllVenues() {
  // Full rows (private identity columns included) only for corporate-desk
  // roles — enforced by the security-definer function.
  const { data, error } = await supabase.rpc('get_my_venue_details').order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function setVenueVerification(id, status, notes = '') {
  const { error } = await supabase
    .from('training_venues')
    .update({ verification_status: status, admin_notes: notes })
    .eq('id', id)
  if (error) throw error
}

export async function assignVenueLabel(id, label) {
  const { error } = await supabase
    .from('training_venues')
    .update({ public_label: label })
    .eq('id', id)
  if (error) throw error
}

export async function notifyUser(userId, title, body, type = 'info', link = null) {
  const { error } = await supabase
    .from('notifications')
    .insert({ user_id: userId, title, body, type, link })
  if (error) throw error
}

export async function logAudit(action, entity, entityId, details = {}) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  const { data: roleRow } = await supabase.from('user_roles').select('role').eq('user_id', user.id).maybeSingle()
  await supabase.from('audit_logs').insert({
    actor_id: user.id,
    actor_role: roleRow?.role || null,
    action,
    entity,
    entity_id: entityId,
    details,
  })
}

export async function fetchAllProfiles() {
  const [{ data, error }, { data: roles }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, phone, company_name, created_at').order('created_at', { ascending: false }),
    supabase.from('user_roles').select('user_id, role'),
  ])
  if (error) throw error
  const byUser = Object.fromEntries((roles || []).map((r) => [r.user_id, r.role]))
  return (data || []).map((u) => ({ ...u, role: { role: byUser[u.id] || null } }))
}

export async function setUserRole(userId, role, assignedBy) {
  const { error } = await supabase
    .from('user_roles')
    .upsert({ user_id: userId, role, assigned_by: assignedBy, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) throw error
}

export async function fetchAuditLogs() {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return data || []
}

export async function fetchAllCommissions() {
  const { data, error } = await supabase
    .from('commissions')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function fetchSupportTickets() {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function fetchPlatformStats() {
  const [props, bookings, inquiries, profiles, roles, venues] = await Promise.all([
    supabase.from('properties').select('id, category, approval_status'),
    supabase.from('bookings').select('id, status, total_price, created_at'),
    supabase.from('venue_inquiries').select('id, status, created_at'),
    supabase.from('profiles').select('id, created_at'),
    supabase.from('user_roles').select('user_id, role'),
    supabase.from('training_venues').select('id, verification_status'),
  ])
  const roleByUser = Object.fromEntries((roles.data || []).map((r) => [r.user_id, r.role]))
  return {
    properties: props.data || [],
    bookings: bookings.data || [],
    inquiries: inquiries.data || [],
    users: (profiles.data || []).map((u) => ({ ...u, role: { role: roleByUser[u.id] || null } })),
    venues: venues.data || [],
  }
}

export async function fetchTicketsForUser() {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createTicket({ subject, message, category }) {
  const { error } = await supabase.from('support_tickets').insert({ subject, message, category })
  if (error) throw error
}
