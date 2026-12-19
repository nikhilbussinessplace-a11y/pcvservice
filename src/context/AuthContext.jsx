import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react'
import { supabase } from '../services/supabase/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadSession = useCallback(async (sessionUser) => {
    if (!sessionUser) {
      setUser(null)
      setProfile(null)
      setRole(null)
      setLoading(false)
      return
    }
    setUser(sessionUser)
    // Role from app metadata is authoritative (users cannot edit it).
    const appRole = sessionUser.app_metadata?.role || null
    let effectiveRole = appRole
    if (!effectiveRole) {
      const { data: roleRow } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', sessionUser.id)
        .maybeSingle()
      effectiveRole = roleRow?.role || 'customer'
    }
    setRole(effectiveRole)
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', sessionUser.id)
      .maybeSingle()
    setProfile(prof || { id: sessionUser.id, full_name: sessionUser.user_metadata?.full_name || '', email: sessionUser.email })
    setLoading(false)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      loadSession(data?.session?.user || null)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null)
        setProfile(null)
        setRole(null)
        setLoading(false)
        return
      }
      // async work wrapped to avoid onAuthStateChange deadlocks
      ;(async () => {
        await loadSession(session?.user || null)
      })()
    })
    return () => subscription.unsubscribe()
  }, [loadSession])

  const signIn = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }, [])

  const signUp = useCallback(async (email, password, meta) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: meta },
    })
    if (error) throw error
    return data
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const resetPassword = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    if (error) throw error
  }, [])

  const updateProfile = useCallback(async (updates) => {
    const { error } = await supabase.from('profiles').update(updates).eq('id', user.id)
    if (error) throw error
    setProfile((p) => ({ ...p, ...updates }))
  }, [user])

  const value = useMemo(() => ({
    user,
    profile,
    role,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updateProfile,
  }), [user, profile, role, loading, signIn, signUp, signOut, resetPassword, updateProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
