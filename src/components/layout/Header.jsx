import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ChevronDown, Menu, X, Bell, LayoutDashboard, LogOut, UserCircle } from 'lucide-react'
import { dashboardPathForRole, ROLE_LABELS } from '../../utils/roles'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-800 text-sm font-bold text-white">SN</span>
      <span className="text-lg font-bold tracking-tight text-navy-900">StayNest</span>
    </Link>
  )
}

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore' },
  { to: '/list-property', label: 'List Your Property' },
  { to: '/partner', label: 'Partner With Us' },
  { to: '/about', link: true, label: 'About Us' },
]

export default function Header() {
  const { user, profile, role, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const close = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const handleSignOut = async () => {
    setDropdownOpen(false)
    await signOut()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/95 backdrop-blur">
      <div className="container-app flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((l) => (
            <NavLink
              key={l.label}
              to={l.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-navy-50 text-navy-900' : 'text-navy-600 hover:bg-navy-50 hover:text-navy-900'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-navy-100 bg-white px-3 py-2 text-sm font-medium text-navy-800 transition-colors hover:bg-navy-50"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-800 text-xs font-semibold text-white">
                  {(profile?.full_name || user.email || '?').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-28 truncate sm:block">{profile?.full_name || user.email}</span>
                <ChevronDown className="h-4 w-4 text-navy-400" />
              </button>
              {dropdownOpen && (
                <div className="absolute right-0 top-12 w-64 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card-hover">
                  <div className="border-b border-navy-50 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-navy-900">{profile?.full_name || user.email}</p>
                    <p className="text-xs text-navy-500">{ROLE_LABELS[role] || 'Customer'}</p>
                  </div>
                  <div className="p-1.5">
                    <button
                      onClick={() => { setDropdownOpen(false); navigate(dashboardPathForRole(role)) }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-navy-700 hover:bg-navy-50"
                    >
                      <LayoutDashboard className="h-4 w-4" /> My Dashboard
                    </button>
                    <button
                      onClick={() => { setDropdownOpen(false); navigate('/dashboard/profile') }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-navy-700 hover:bg-navy-50"
                    >
                      <UserCircle className="h-4 w-4" /> Profile
                    </button>
                    <button
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-secondary !px-4 !py-2">Log In</Link>
              <Link to="/register" className="btn-primary !px-4 !py-2">Sign Up</Link>
            </div>
          )}
          <button
            className="rounded-lg p-2 text-navy-700 hover:bg-navy-50 lg:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-navy-100 bg-white px-4 pb-4 pt-2 lg:hidden">
          {navLinks.map((l) => (
            <NavLink
              key={l.label}
              to={l.to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-navy-50 text-navy-900' : 'text-navy-600'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
          {!user && (
            <div className="mt-2 flex gap-2">
              <Link to="/login" className="btn-secondary flex-1" onClick={() => setMenuOpen(false)}>Log In</Link>
              <Link to="/register" className="btn-primary flex-1" onClick={() => setMenuOpen(false)}>Sign Up</Link>
            </div>
          )}
        </nav>
      )}
    </header>
  )
}

export { Logo }
