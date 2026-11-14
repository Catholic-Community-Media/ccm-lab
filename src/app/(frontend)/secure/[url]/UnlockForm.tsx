'use client'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

export function UnlockForm({ id, name }: { id: number | string; name: string }) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/secure-pages/${id}/unlock`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
      })
      if (res.ok) {
        router.refresh()
        return
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      setError(data.error ?? 'Something went wrong. Please try again.')
    } catch {
      setError('Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  return (
    <main className="page cms-page">
      <h1>{name}</h1>
      <p>This page is protected. Enter the password to continue.</p>
      <form onSubmit={submit} style={{ display: 'grid', gap: '0.75rem', maxWidth: '24rem' }}>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        <button type="submit" disabled={busy}>Open page</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
  )
}
