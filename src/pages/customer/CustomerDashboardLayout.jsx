import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'
import { CalendarDays, Building2, Bell, LifeBuoy, UserCircle, Landmark, Heart, Star } from 'lucide-react'

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: CalendarDays, end: true },
  { to: '/dashboard/bookings', label: 'My Bookings', icon: Building2 },
  { to: '/dashboard/saved', label: 'Saved Properties', icon: Heart },
  { to: '/dashboard/corporate', label: 'Corporate Inquiries', icon: Landmark },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/support', label: 'Support Tickets', icon: LifeBuoy },
  { to: '/dashboard/profile', label: 'My Profile', icon: UserCircle },
]

export function CustomerDashboardLayout() {
  return <DashboardShell nav={NAV} title="Customer Dashboard" />
}

export function DashboardShell({ nav, title }) {
  const { user, profile, role } = useAuth()
  const { notifications } = useNotifications()
  const unread = notifications.filter((n) => !n.is_read).length
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="container-app py-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-navy-500">
          {profile?.full_name || user?.email}
          {unread > 0 && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">{unread} unread notification{unread > 1 ? 's' : ''}</span>}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="card h-fit p-3">
          <nav className="space-y-1">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-navy-800 text-white' : 'text-navy-600 hover:bg-navy-50 hover:text-navy-900'
                  }`
                }
              >
                <item.icon style={{ width: 18, height: 18 }} />
                {item.label}
                {item.label === 'Notifications' && unread > 0 && (
                  <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white">{unread}</span>
                )}
              </NavLink>
            ))}
          </nav>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
