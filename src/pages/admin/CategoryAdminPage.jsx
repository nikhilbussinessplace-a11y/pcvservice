import { DashboardShell } from '../customer/CustomerDashboardLayout'
import { AdminApprovals, AdminBookings, AdminCommissions } from '../../dashboards/admin/AdminShared'
import { ShieldCheck, CalendarClock, Percent } from 'lucide-react'

export default function CategoryAdminPage({ title, category, categoryLabel, commissionSource }) {
  const nav = [
    { to: '.', label: 'Approvals & Bookings', icon: ShieldCheck, end: true },
  ]

  return (
    <DashboardShell nav={nav} title={title}>
      <div className="space-y-10">
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-900"><ShieldCheck className="h-5 w-5 text-navy-400" /> Listing approvals</h2>
          <AdminApprovals category={category} categoryLabel={categoryLabel} />
        </section>
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-900"><CalendarClock className="h-5 w-5 text-navy-400" /> Bookings monitor</h2>
          <AdminBookings category={category} categoryLabel={categoryLabel} />
        </section>
        {commissionSource && (
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-900"><Percent className="h-5 w-5 text-navy-400" /> Commissions</h2>
            <AdminCommissions source={commissionSource} />
          </section>
        )}
      </div>
    </DashboardShell>
  )
}
