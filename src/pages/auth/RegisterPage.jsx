import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { dashboardPathForRole } from '../../utils/roles'
import { UserPlus, Building, User, Landmark, Info } from 'lucide-react'

const ACCOUNT_TYPES = [
  { value: 'customer', label: 'Customer', icon: User, hint: 'Book PGs, co-living and training venues' },
  { value: 'pg_owner', label: 'PG / Property Owner', icon: Building, hint: 'List and manage PG properties' },
  { value: 'coliving_owner', label: 'Co-Living Operator', icon: Building, hint: 'List and manage co-living spaces' },
  { value: 'hotel_partner', label: 'Hotel / Venue Partner', icon: Landmark, hint: 'List corporate training venues' },
]

export default function RegisterPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    company_name: '',
    signup_role: params.get('role') || 'customer',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const isBusiness = form.signup_role !== 'customer'

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const meta = {
        full_name: form.full_name,
        phone: form.phone,
        signup_role: form.signup_role,
        ...(form.company_name ? { company_name: form.company_name } : {}),
      }
      await signUp(form.email, form.password, meta)
      setSuccess(true)
      const role = form.signup_role === 'customer' ? null : form.signup_role
      setTimeout(() => navigate(dashboardPathForRole(role)), 1200)
    } catch (err) {
      setError(
        err.message?.includes('already registered')
          ? 'An account with this email already exists. Try logging in.'
          : err.message || 'Could not create the account.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container-app flex justify-center py-14">
      <div className="w-full max-w-lg">
        <form onSubmit={submit} className="card p-8">
          <h1 className="text-2xl font-bold text-navy-900">Create your account</h1>
          <p className="mt-1 text-sm text-navy-500">Join StayNest as a customer or a business partner.</p>

          <div className="mt-6">
            <p className="label">I am a…</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {ACCOUNT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => set({ signup_role: t.value })}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                    form.signup_role === t.value
                      ? 'border-sky-soft-500 bg-sky-soft-50 ring-1 ring-sky-soft-300'
                      : 'border-navy-100 bg-white hover:border-navy-300'
                  }`}
                >
                  <t.icon className="mt-0.5 h-5 w-5 text-navy-700" style={{ width: 20, height: 20 }} />
                  <span>
                    <span className="block text-sm font-semibold text-navy-900">{t.label}</span>
                    <span className="block text-xs text-navy-500">{t.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="label">Full name *</label>
              <input required value={form.full_name} onChange={(e) => set({ full_name: e.target.value })} className="input" placeholder="Your name" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Email *</label>
                <input type="email" required value={form.email} onChange={(e) => set({ email: e.target.value })} className="input" placeholder="you@example.com" />
              </div>
              <div>
                <label className="label">Phone</label>
                <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="input" placeholder="+91 …" />
              </div>
            </div>
            {isBusiness && (
              <div>
                <label className="label">Business name</label>
                <input value={form.company_name} onChange={(e) => set({ company_name: e.target.value })} className="input" placeholder="Your business / hotel name" />
              </div>
            )}
            <div>
              <label className="label">Password * <span className="text-xs font-normal text-navy-400">(min 8 chars, mix letters, numbers &amp; symbols)</span></label>
              <input type="password" required minLength={8} value={form.password} onChange={(e) => set({ password: e.target.value })} className="input" placeholder="••••••••" />
            </div>
          </div>

          <p className="mt-4 flex items-start gap-1.5 rounded-xl bg-navy-50 px-3 py-2.5 text-xs text-navy-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Admin and staff accounts are created only by the Super Admin — they cannot be self-registered here.
          </p>

          {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
          {success && <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">Account created! Taking you to your dashboard…</p>}

          <button type="submit" disabled={loading} className="btn-primary mt-6 w-full !py-3">
            <UserPlus className="h-4 w-4" /> {loading ? 'Creating account…' : 'Create Account'}
          </button>

          <p className="mt-4 text-center text-sm text-navy-500">
            Already have an account? <Link to="/login" className="font-semibold text-sky-soft-700 hover:underline">Log in</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
