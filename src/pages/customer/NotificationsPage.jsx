import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'
import { EmptyState } from '../../components/common/UI'
import { formatDate } from '../../utils/format'
import { Bell, CheckCheck } from 'lucide-react'

export default function NotificationsPage() {
  const { user } = useAuth()
  const { notifications, fetchNotifications, markRead, markAllRead } = useNotifications()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchNotifications().finally(() => setLoading(false))
  }, [fetchNotifications])

  if (loading) return <p className="text-sm text-navy-500">Loading notifications…</p>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-navy-900">Notifications</h2>
        {notifications.some((n) => !n.is_read) && (
          <button onClick={markAllRead} className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-soft-700 hover:underline">
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="Booking updates and alerts will appear here." />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <button
              key={n.id}
              onClick={() => markRead(n.id)}
              className={`card flex w-full items-start gap-3 p-4 text-left transition-shadow hover:shadow-card-hover ${n.is_read ? 'opacity-70' : ''}`}
            >
              <span className={`mt-1 flex h-2 w-2 shrink-0 rounded-full ${n.is_read ? 'bg-navy-200' : 'bg-sky-soft-500'}`} />
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-navy-900">{n.title}</span>
                  {!n.is_read && <span className="badge bg-sky-soft-50 text-sky-soft-700">New</span>}
                </span>
                <span className="mt-0.5 block text-sm text-navy-600">{n.body}</span>
                <span className="mt-1 block text-xs text-navy-400">{formatDate(n.created_at)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
