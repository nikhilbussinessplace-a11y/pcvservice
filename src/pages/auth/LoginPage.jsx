import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { dashboardPathForRole } from '../../utils/roles'
import { LogIn, Lock } from 'lucide-react'

const DEMO_ACCOUNTS = [
  { email: 'customer@staynest.demo', label: 'Customer' },
  { email: 'owner@staynest.demo', label: 'PG Owner' },
  { email: 'coliving@staynest.demo', label: 'Co-Living Owner' },
  { email: 'hotel@staynest.demo', label: 'Hotel Partner' },
  { email: 'corpadmin@staynest.demo', label: 'Corporate Admin' },
  { email: 'superadmin@staynest.demo', label: 'Super Admin' },
]
const DEMO_PASSWORD = 'StayNest!2026x'

export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await signIn(email, password)
      const role = data?.user?.app_metadata?.role
      const fallback = location.state?.from || '/'
      navigate(dashboardPathForRole(role) !== '/' ? dashboardPathForRole(role) : fallback)
    } catch (err) {
      setError(err.message === 'Invalid login credentials' ? 'Incorrect email or password.' : err.message)
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail)
    setPassword(DEMO_PASSWORD)
  }

  return (
    <div className="container-app flex justify-center py-14">
      <div className="w-full max-w-md">
        <form onSubmit={submit} className="card p-8">
          <h1 className="text-2xl font-bold text-navy-900">Welcome back</h1>
          <p className="mt-1 text-sm text-navy-500">Log in to manage bookings, listings and inquiries.</p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="label">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="••••••••" />
            </div>
          </div>

          {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary mt-6 w-full !py-3">
            <LogIn className="h-4 w-4" /> {loading ? 'Logging in…' : 'Log In'}
          </button>

          <div className="mt-4 flex items-center justify-between text-sm">
            <Link to="/reset-password" className="font-medium text-sky-soft-700 hover:underline">Forgot password?</Link>
            <Link to="/register" className="font-medium text-sky-soft-700 hover:underline">Create account</Link>
          </div>
        </form>

        <div className="card mt-4 p-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><Lock className="h-4 w-4 text-navy-400" /> Demo accounts</p>
          <p className="mt-1 text-xs text-navy-500">Click to fill. Password: {DEMO_PASSWORD}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => fillDemo(d.email)}
                className="rounded-xl border border-navy-100 px-3 py-2 text-left text-xs transition-colors hover:border-sky-soft-300 hover:bg-sky-soft-50"
              >
                <span className="block font-semibold text-navy-800">{d.label}</span>
                <span className="block truncate text-navy-400">{d.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
