export const ROLE_LABELS = {
  customer: 'Customer',
  pg_owner: 'PG Owner',
  coliving_owner: 'Co-Living Owner',
  hotel_partner: 'Hotel Partner',
  pg_verification_executive: 'PG Verification Executive',
  coliving_executive: 'Co-Living Executive',
  corporate_booking_executive: 'Corporate Booking Executive',
  hotel_partner_manager: 'Hotel Partner Manager',
  customer_support_executive: 'Customer Support Executive',
  finance_executive: 'Finance Executive',
  pg_admin: "Men's PG Admin",
  coliving_admin: 'Co-Living Admin',
  corporate_admin: 'Corporate Training Admin',
  super_admin: 'Super Admin',
}

export const STAFF_ROLES = [
  'pg_verification_executive',
  'coliving_executive',
  'corporate_booking_executive',
  'hotel_partner_manager',
  'customer_support_executive',
  'finance_executive',
]

export const ADMIN_ROLES = ['pg_admin', 'coliving_admin', 'corporate_admin', 'super_admin']

export const CATEGORY_ADMIN = {
  pg_admin: 'mens_pg',
  coliving_admin: 'coliving',
  corporate_admin: 'corporate',
}

export function dashboardPathForRole(role) {
  switch (role) {
    case 'customer': return '/dashboard'
    case 'pg_owner': return '/owner/dashboard'
    case 'coliving_owner': return '/owner/dashboard'
    case 'hotel_partner': return '/partner/dashboard'
    case 'pg_admin': return '/admin/pg'
    case 'coliving_admin': return '/admin/coliving'
    case 'corporate_admin': return '/admin/corporate'
    case 'super_admin': return '/admin/super'
    case 'pg_verification_executive': return '/admin/pg'
    case 'coliving_executive': return '/admin/coliving'
    case 'corporate_booking_executive': return '/admin/corporate'
    case 'hotel_partner_manager': return '/admin/corporate'
    case 'customer_support_executive': return '/admin/support'
    case 'finance_executive': return '/admin/finance'
    default: return '/'
  }
}

export function isStaffRole(role) {
  return STAFF_ROLES.includes(role) || ADMIN_ROLES.includes(role)
}
