import { useState, useCallback } from 'react'
import { supabase } from '../services/supabase/client'
import { useAuth } from '../context/AuthContext'

export function useNotifications() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchNotifications = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
    if (!error) setNotifications(data || [])
    setLoading(false)
  }, [user])

  const markRead = useCallback(async (id) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    setNotifications((list) => list.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
  }, [])

  const markAllRead = useCallback(async () => {
    if (!user) return
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id)
    setNotifications((list) => list.map((n) => ({ ...n, is_read: true })))
  }, [user])

  return { notifications, loading, fetchNotifications, markRead, markAllRead }
}
