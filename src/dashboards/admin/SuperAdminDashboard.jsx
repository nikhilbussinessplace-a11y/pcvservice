import { useEffect, useState } from 'react'
import { fetchPlatformStats, fetchAllProfiles, setUserRole, fetchAuditLogs, notifyUser, logAudit } from '../../services/admin/adminService'
import { supabase } from '../../services/supabase/client'
import { StatusBadge, EmptyState } from '../../components/common/UI'
import { formatCurrency, formatDate } from '../../utils/format'
import { ROLE_LABELS } from '../../utils/roles'
import { Users, Building2, CalendarCheck, Wallet, ClipboardList, ScrollText, UserPlus, X } from 'lucide-react'

function MiniBars({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="flex h-40 items-end gap-2">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
          <div className="w-full rounded-t-lg bg-sky-soft-500 transition-all" style={{ height: `${Math.max(4, (d.value / max) * 100)}%` }} title={`${d.label}: ${d.value}`} />
          <span className="text-[10px] text-navy-400">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export function SuperAdminDashboard() {
  const [stats, setStats] = useState(null)
  const [profiles, setProfiles] = useState(null)
  const [logs, setLogs] = useState(null)
  const [msg, setMsg] = useState(null)
  const [tab, setTab] = useState('overview')
  const [creating, setCreating] = useState(false)

  const load = () => {
    fetchPlatformStats().then(setStats).catch(() => setStats({ properties: [], bookings: [], inquiries: [], users: [], venues: [] }))
    fetchAllProfiles().then(setProfiles).catch(() => setProfiles([]))
    fetchAuditLogs().then(setLogs).catch(() => setLogs([]))
  }
  useEffect(() => { load() }, [])

  const say = (ok, text) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 4000) }

  if (stats === null) return <p className="text-sm text-navy-500">Loading platform overview…</p>

  const customers = stats.users.filter((u) => u.role?.role === 'customer').length
  const owners = stats.users.filter((u) => ['pg_owner', 'coliving_owner'].includes(u.role?.role)).length
  const partners = stats.users.filter((u) => u.role?.role === 'hotel_partner').length
  const staff = stats.users.filter((u) => !['customer', 'pg_owner', 'coliving_owner', 'hotel_partner'].includes(u.role?.role)).length
  const pgListings = stats.properties.filter((p) => p.category === 'mens_pg' || p.category === 'womens_pg').length
  const colistings = stats.properties.filter((p) => p.category === 'coliving').length
  const pendingApprovals = stats.properties.filter((p) => p.approval_status === 'pending').length
  const revenue = stats.bookings.filter((b) => b.status === 'approved').reduce((s, b) => s + (b.total_price || 0), 0)

  const monthly = []
  for (let m = 0; m < 12; m++) {
    const key = `${new Date().getFullYear()}-${String(m + 1).padStart(2, '0')}`
    monthly.push({
      label: new Date(new Date().getFullYear(), m, 1).toLocaleString('en', { month: 'short' }),
      value: stats.bookings.filter((b) => b.created_at?.startsWith(key)).reduce((s, b) => s + (b.total_price || 0), 0),
    })
  }
  const byCategory = [
    { label: "Men's PG", value: stats.properties.filter((p) => p.category === 'mens_pg').length },
    { label: "Women's PG", value: stats.properties.filter((p) => p.category === 'womens_pg').length },
    { label: 'Co-Living', value: colistings },
    { label: 'Venues', value: stats.venues.length },
  ]

  const statCards = [
    { label: 'Total customers', value: customers, icon: Users },
    { label: 'Owners (PG + Co-Living)', value: owners, icon: Building2 },
    { label: 'Hotel partners', value: partners, icon: Building2 },
    { label: 'Staff & admins', value: staff, icon: ClipboardList },
    { label: 'PG listings', value: pgListings, icon: Building2 },
    { label: 'Co-Living listings', value: colistings, icon: Building2 },
    { label: 'Training venues', value: stats.venues.length, icon: Building2 },
    { label: 'Total bookings', value: stats.bookings.length + stats.inquiries.length, icon: CalendarCheck },
    { label: 'Pending approvals', value: pendingApprovals, icon: ClipboardList },
    { label: 'Booked revenue', value: formatCurrency(revenue), icon: Wallet },
  ]

  return (
    <div className="space-y-8">
      {msg && <p className={`rounded-xl px-3 py-2.5 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      <div className="flex flex-wrap gap-2">
        {[['overview', 'Overview'], ['users', 'User & role management'], ['staff', 'Create staff account'], ['audit', 'Audit logs']].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)} className={`rounded-full border px-4 py-2 text-sm font-medium ${tab === v ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300'}`}>{l}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-5">
            {statCards.map((s) => (
              <div key={s.label} className="card p-5">
                <div className="flex items-center justify-between"><p className="text-xs text-navy-500">{s.label}</p><s.icon className="h-4 w-4 text-navy-300" /></div>
                <p className="mt-1.5 text-xl font-bold text-navy-900">{s.value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-6">
              <h3 className="mb-4 font-bold text-navy-900">Booked value by month ({new Date().getFullYear()})</h3>
              <MiniBars data={monthly} />
            </div>
            <div className="card p-6">
              <h3 className="mb-4 font-bold text-navy-900">Category-wise listings</h3>
              <MiniBars data={byCategory} />
            </div>
          </div>
        </>
      )}

      {tab === 'users' && profiles && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-400">
                <th className="px-4 py-3">Name</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Current role</th><th className="px-4 py-3">Change role</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((u) => (
                <tr key={u.id} className="border-b border-navy-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-900">{u.full_name || 'Unnamed'}</p>
                    {u.company_name && <p className="text-xs text-navy-400">{u.company_name}</p>}
                  </td>
                  <td className="px-4 py-3 text-navy-600">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3"><StatusBadge status={u.role?.role || 'none'} /></td>
                  <td className="px-4 py-3">
                    <RoleSelect userId={u.id} current={u.role?.role || 'customer'} onDone={(r) => { say(true, 'Role updated.'); logAudit('role_change', 'user_roles', u.id, { role: r }); load() }} say={say} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'staff' && (creating
        ? <CreateStaffForm onDone={(email) => { setCreating(false); say(true, `Staff account for ${email} created with password StayNest!2026x — share it securely.`); load() }} onCancel={() => setCreating(false)} say={say} />
        : <button onClick={() => setCreating(true)} className="btn-primary"><UserPlus className="h-4 w-4" /> New staff account</button>)}

      {tab === 'audit' && (logs === null ? <p>Loading…</p> : logs.length === 0 ? (
        <EmptyState icon={ScrollText} title="No audit entries yet" description="Admin and staff actions are recorded here." />
      ) : (
        <div className="card divide-y divide-navy-50">
          {logs.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <p><span className="font-semibold text-navy-900">{l.action.replace(/_/g, ' ')}</span> <span className="text-navy-500">on {l.entity} by {ROLE_LABELS[l.actor_role] || l.actor_role || 'system'}</span></p>
              <p className="text-xs text-navy-400">{formatDate(l.created_at)}</p>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function RoleSelect({ userId, current, onDone, say }) {
  const [role, setRole] = useState(current)
  const [busy, setBusy] = useState(false)
  const options = ['customer', 'pg_owner', 'coliving_owner', 'hotel_partner', ...Object.keys(ROLE_LABELS).filter((r) => !['customer', 'pg_owner', 'coliving_owner', 'hotel_partner'].includes(r))]

  const change = async (next) => {
    setRole(next); setBusy(true)
    try {
      if (['pg_owner', 'coliving_owner', 'hotel_partner'].includes(next)) {
        const table = next === 'hotel_partner' ? 'hotel_partners' : 'owners'
        await supabase.from(table).upsert({ user_id: userId }, { onConflict: 'user_id' })
      }
      await setUserRole(userId, next, (await supabase.auth.getUser()).data.user?.id)
      // app_metadata can only be changed server-side; user_roles drives live authorization for staff
      onDone(next)
    } catch (err) {
      say(false, err.message)
      setRole(current)
    } finally { setBusy(false) }
  }

  return (
    <select value={role} disabled={busy} onChange={(e) => change(e.target.value)} className="input !w-auto !py-1.5 text-xs">
      {options.map((r) => <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>)}
    </select>
  )
}

function CreateStaffForm({ onDone, onCancel, say }) {
  const STAFF_OPTIONS = [
    ['pg_verification_executive', "PG Verification Executive"], ['coliving_executive', 'Co-Living Executive'],
    ['corporate_booking_executive', 'Corporate Booking Executive'], ['hotel_partner_manager', 'Hotel Partner Manager'],
    ['customer_support_executive', 'Customer Support Executive'], ['finance_executive', 'Finance Executive'],
    ['pg_admin', "Men's PG Admin"], ['coliving_admin', 'Co-Living Admin'], ['corporate_admin', 'Corporate Training Admin'],
  ]
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('customer_support_executive')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await supabase.functions.invoke('create-staff', { body: { email, full_name: fullName, role } })
      if (res.error) throw new Error(res.error.message)
      if (res.data?.error) throw new Error(res.data.error)
      onDone(email)
    } catch (err) { say(false, err.message || 'Could not create the staff account.') } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="card max-w-lg space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-bold text-navy-900"><UserPlus className="h-5 w-5" /> Create staff account</h3>
        <button type="button" onClick={onCancel} className="rounded p-1 hover:bg-navy-50"><X className="h-5 w-5" /></button>
      </div>
      <p className="text-sm text-navy-500">Staff accounts are created by Supabase server code so their admin role is stored in protected metadata — it cannot be self-assigned.</p>
      <div><label className="label">Full name</label><input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" /></div>
      <div><label className="label">Work email</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" /></div>
      <div>
        <label className="label">Role</label>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input">
          {STAFF_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Creating…' : 'Create account'}</button>
    </form>
  )
}
