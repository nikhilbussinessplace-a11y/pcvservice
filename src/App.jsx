import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import PublicLayout from './components/layout/PublicLayout'
import DashboardLayout from './components/layout/DashboardLayout'
import { dashboardPathForRole, isStaffRole } from './utils/roles'

import HomePage from './pages/home/HomePage'
import ExplorePage from './pages/home/ExplorePage'
import MensPGPage from './pages/mens-pg/MensPGPage'
import WomensPGPage from './pages/womens-pg/WomensPGPage'
import ColivingPage from './pages/coliving/ColivingPage'
import PropertyDetailPage from './pages/shared/PropertyDetailPage'
import TrainingVenuesPage from './pages/training-venues/TrainingVenuesPage'
import VenueDetailPage from './pages/training-venues/VenueDetailPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'

import { CustomerDashboardLayout } from './pages/customer/CustomerDashboardLayout'
import CustomerOverview from './pages/customer/CustomerOverview'
import MyBookings from './pages/customer/MyBookings'
import SavedProperties from './pages/customer/SavedProperties'
import CorporateInquiries from './pages/customer/CorporateInquiries'
import NotificationsPage from './pages/customer/NotificationsPage'
import SupportTickets from './pages/customer/SupportTickets'
import ProfilePage from './pages/customer/ProfilePage'

import { OwnerOverview } from './dashboards/pg-owner/OwnerOverview'
import { OwnerProperties } from './dashboards/pg-owner/OwnerProperties'
import { OwnerRooms } from './dashboards/pg-owner/OwnerRooms'
import { OwnerTenants } from './dashboards/pg-owner/OwnerTenants'
import { OwnerRent } from './dashboards/pg-owner/OwnerRent'
import { OwnerReports } from './dashboards/pg-owner/OwnerReports'
import { OwnerBookings } from './dashboards/pg-owner/OwnerBookings'

import { PartnerVenues } from './dashboards/hotel-partner/PartnerVenues'
import { PartnerAvailability } from './dashboards/hotel-partner/PartnerAvailability'
import { PartnerRevenue } from './dashboards/hotel-partner/PartnerRevenue'

import CategoryAdminPage from './pages/admin/CategoryAdminPage'
import { CorporateAdminDashboard } from './dashboards/admin/CorporateAdmin'
import { SuperAdminDashboard } from './dashboards/admin/SuperAdminDashboard'
import { SupportDesk, FinanceDesk } from './dashboards/admin/StaffDesks'

import AboutPage from './pages/static/AboutPage'
import ListPropertyPage from './pages/static/ListPropertyPage'
import PartnerPage from './pages/static/PartnerPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0 }) }, [pathname])
  return null
}

function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-navy-100 border-t-navy-700" />
    </div>
  )
}

const OWNER_NAV = [
  { to: '/owner/dashboard', label: 'Overview', end: true },
  { to: '/owner/properties', label: 'Properties' },
  { to: '/owner/rooms', label: 'Rooms & Beds' },
  { to: '/owner/tenants', label: 'Tenants' },
  { to: '/owner/rent', label: 'Rent Tracking' },
  { to: '/owner/bookings', label: 'Bookings' },
  { to: '/owner/reports', label: 'Reports' },
]
const PARTNER_NAV = [
  { to: '/partner/dashboard', label: 'My Venues' },
  { to: '/partner/availability', label: 'Availability Calendar' },
  { to: '/partner/revenue', label: 'Revenue' },
]

function OwnerShell() {
  const { role } = useAuth()
  return (
    <DashboardLayout
      nav={OWNER_NAV}
      title={role === 'coliving_owner' ? 'Co-Living Owner Dashboard' : 'PG Owner Dashboard'}
      accent="bg-sky-soft-600"
    />
  )
}

function PartnerShell() {
  return <DashboardLayout nav={PARTNER_NAV} title="Training Venue Partner Dashboard" accent="bg-sky-soft-600" />
}

function RequireRole({ roles, children }) {
  const { user, role, loading } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(role)) return <Navigate to={dashboardPathForRole(role)} replace />
  return children
}

function LoginRoute() {
  const { user, role, loading } = useAuth()
  if (loading) return <Loading />
  if (user) return <Navigate to={dashboardPathForRole(role)} replace />
  return <LoginPage />
}

function HomeRoute() {
  const { user, role, loading } = useAuth()
  // Signed-in staff land straight on their dashboard; customers can browse freely.
  if (!loading && user && isStaffRole(role)) return <Navigate to={dashboardPathForRole(role)} replace />
  return <HomePage />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Public site */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/mens-pg" element={<MensPGPage />} />
            <Route path="/womens-pg" element={<WomensPGPage />} />
            <Route path="/coliving" element={<ColivingPage />} />
            <Route path="/property/:id" element={<PropertyDetailPage />} />
            <Route path="/training-venues" element={<TrainingVenuesPage />} />
            <Route path="/training-venues/:id" element={<VenueDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/list-property" element={<ListPropertyPage />} />
            <Route path="/partner" element={<PartnerPage />} />
          </Route>

          {/* Auth */}
          <Route path="/login" element={<LoginRoute />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Customer dashboard */}
          <Route path="/dashboard" element={<RequireRole roles={['customer']}><CustomerDashboardLayout /></RequireRole>}>
            <Route index element={<CustomerOverview />} />
            <Route path="bookings" element={<MyBookings />} />
            <Route path="saved" element={<SavedProperties />} />
            <Route path="corporate" element={<CorporateInquiries />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="support" element={<SupportTickets />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* PG / Co-Living owner dashboard */}
          <Route path="/owner" element={<RequireRole roles={['pg_owner', 'coliving_owner']}><OwnerShell /></RequireRole>}>
            <Route index element={<Navigate to="/owner/dashboard" replace />} />
            <Route path="dashboard" element={<OwnerOverview />} />
            <Route path="properties" element={<OwnerProperties />} />
            <Route path="rooms" element={<OwnerRooms />} />
            <Route path="tenants" element={<OwnerTenants />} />
            <Route path="rent" element={<OwnerRent />} />
            <Route path="bookings" element={<OwnerBookings />} />
            <Route path="reports" element={<OwnerReports />} />
          </Route>

          {/* Hotel partner dashboard */}
          <Route path="/partner" element={<RequireRole roles={['hotel_partner']}><PartnerShell /></RequireRole>}>
            <Route index element={<Navigate to="/partner/dashboard" replace />} />
            <Route path="dashboard" element={<PartnerVenues />} />
            <Route path="venues" element={<PartnerVenues />} />
            <Route path="availability" element={<PartnerAvailability />} />
            <Route path="revenue" element={<PartnerRevenue />} />
          </Route>

          {/* Category admin dashboards */}
          <Route path="/admin/pg" element={<RequireRole roles={['pg_admin', 'super_admin', 'pg_verification_executive']}><CategoryAdminPage key="pg" title="Men's PG Admin" category="mens_pg" categoryLabel="Men's PG" commissionSource="mens_pg" /></RequireRole>} />
          <Route path="/admin/womens-pg" element={<RequireRole roles={['pg_admin', 'super_admin', 'pg_verification_executive']}><CategoryAdminPage key="wpg" title="Women's PG Admin" category="womens_pg" categoryLabel="Women's PG" commissionSource="womens_pg" /></RequireRole>} />
          <Route path="/admin/coliving" element={<RequireRole roles={['coliving_admin', 'super_admin', 'coliving_executive']}><CategoryAdminPage key="cl" title="Co-Living Admin" category="coliving" categoryLabel="Co-Living" commissionSource="coliving" /></RequireRole>} />
          <Route path="/admin/corporate" element={<RequireRole roles={['corporate_admin', 'super_admin', 'corporate_booking_executive', 'hotel_partner_manager']}><CorporateAdminDashboard /></RequireRole>} />
          <Route path="/admin/support" element={<RequireRole roles={['super_admin', 'customer_support_executive']}><SupportDesk /></RequireRole>} />
          <Route path="/admin/finance" element={<RequireRole roles={['super_admin', 'finance_executive']}><FinanceDesk /></RequireRole>} />

          {/* Super admin */}
          <Route path="/admin/super" element={<RequireRole roles={['super_admin']}><SuperAdminDashboard /></RequireRole>} />
          <Route path="/admin" element={<Navigate to="/admin/super" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
