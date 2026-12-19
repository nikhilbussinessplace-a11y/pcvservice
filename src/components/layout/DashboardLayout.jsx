import { useState } from 'react'
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Logo } from './Header'
import { LayoutDashboard, LogOut, Menu, X } from 'lucide-react'
import { ROLE_LABELS } from '../../utils/roles'

export default function DashboardLayout({ nav, title, accent = 'bg-navy-800' }) {
  const { user, profile, role, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const sidebar = (
    <nav className="space-y-1">
      {nav.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive || (item.exactEnd && location.pathname.startsWith(item.to))
                ? 'bg-navy-800 text-white'
                : 'text-navy-600 hover:bg-navy-50 hover:text-navy-900'
            }`
          }
        >
          <item.icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-navy-100 bg-white px-4 py-6 lg:flex">
        <Logo />
        <div className="mt-6 flex-1 overflow-y-auto">{sidebar}</div>
        <div className="border-t border-navy-100 pt-4">
          <p className="truncate text-sm font-semibold text-navy-900">{profile?.full_name || user?.email}</p>
          <p className="text-xs text-navy-500">{ROLE_LABELS[role] || ''}</p>
          <div className="mt-3 space-y-1">
            <Link to="/" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-navy-600 hover:bg-navy-50">
              <LayoutDashboard style={{ width: 18, height: 18 }} /> Back to Website
            </Link>
            <button onClick={handleSignOut} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50">
              <LogOut style={{ width: 18, height: 18 }} /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-navy-100 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 hover:bg-navy-50 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle sidebar">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h1 className="text-base font-bold text-navy-900 sm:text-lg">{title}</h1>
          </div>
          <span className={`hidden rounded-full px-3 py-1 text-xs font-semibold text-white sm:block ${accent}`}>
            {ROLE_LABELS[role] || 'Dashboard'}
          </span>
        </header>

        {open && (
          <div className="fixed inset-0 top-16 z-30 bg-white p-4 lg:hidden">
            {sidebar}
            <div className="mt-4 space-y-1 border-t border-navy-100 pt-4">
              <Link to="/" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-navy-600 hover:bg-navy-50">
                <LayoutDashboard style={{ width: 18, height: 18 }} /> Back to Website
              </Link>
              <button onClick={handleSignOut} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                <LogOut style={{ width: 18, height: 18 }} /> Sign Out
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
