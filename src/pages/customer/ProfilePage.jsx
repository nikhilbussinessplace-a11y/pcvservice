import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { ROLE_LABELS } from '../../utils/roles'

export default function ProfilePage() {
  const { user, profile, role, updateProfile } = useAuth()
  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
    company_name: profile?.company_name || '',
  })
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSaved(false)
    try {
      await updateProfile({
        full_name: form.full_name,
        phone: form.phone,
        company_name: form.company_name,
      })
      setSaved(true)
    } catch (err) {
      setError(err.message || 'Could not save profile.')
    }
  }

  return (
    <form onSubmit={submit} className="card max-w-xl space-y-5 p-6">
      <div>
        <h2 className="text-lg font-bold text-navy-900">My Profile</h2>
        <p className="text-sm text-navy-500">Account type: {ROLE_LABELS[role] || 'Customer'} · {user?.email}</p>
      </div>

      <div>
        <label className="label">Full name</label>
        <input value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} className="input" />
      </div>
      <div>
        <label className="label">Phone</label>
        <input value={form.phone || ''} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="input" />
      </div>
      <div>
        <label className="label">Company name <span className="text-xs font-normal text-navy-400">(used for corporate bookings)</span></label>
        <input value={form.company_name || ''} onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))} className="input" />
      </div>

      {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
      {saved && <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">Profile saved.</p>}

      <button type="submit" className="btn-primary">Save Changes</button>
    </form>
  )
}
