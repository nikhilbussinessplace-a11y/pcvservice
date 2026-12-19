import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { KeyRound } from 'lucide-react'

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container-app flex justify-center py-14">
      <form onSubmit={submit} className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-navy-900">Reset your password</h1>
        <p className="mt-1 text-sm text-navy-500">Enter your account email and we will send you a reset link.</p>

        <div className="mt-6">
          <label className="label">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
        </div>

        {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
        {sent && <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">Reset email sent. Check your inbox for the link.</p>}

        <button type="submit" disabled={loading || sent} className="btn-primary mt-6 w-full !py-3">
          <KeyRound className="h-4 w-4" /> {loading ? 'Sending…' : 'Send Reset Link'}
        </button>

        <p className="mt-4 text-center text-sm text-navy-500">
          <Link to="/login" className="font-semibold text-sky-soft-700 hover:underline">Back to login</Link>
        </p>
      </form>
    </div>
  )
}
