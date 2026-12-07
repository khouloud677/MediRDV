import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { homeFor, useAuth } from '../../shared/auth'
import { errorMessage } from '../../shared/api'
import { ErrorBox } from '../../shared/ui'

const DEMO = [
  { label: 'Patient', email: 'khouloud@medical.tn', pwd: 'Patient123!' },
  { label: 'Médecin', email: 'dr.bensalah@medical.tn', pwd: 'Doctor123!' },
  { label: 'Admin', email: 'admin@medical.tn', pwd: 'Admin123!' },
]

export default function LoginPage() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try { nav(homeFor((await login(email, password)).role)) }
    catch (err) { setError(errorMessage(err)) }
    finally { setBusy(false) }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-6">Connexion</h1>
      <form onSubmit={submit} className="card space-y-4 p-6">
        {error && <ErrorBox text={error} />}
        <label className="block"><span className="label">Adresse e-mail</span>
          <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block"><span className="label">Mot de passe</span>
          <input className="input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        <p className="text-center text-sm text-muted">Pas encore de compte ? <Link className="font-medium text-brand hover:underline" to="/register">Créer un compte</Link></p>
      </form>

      <div className="mt-6 rounded-xl border border-dashed border-sage bg-sage-soft/60 p-4">
        <p className="mb-2 text-sm font-medium text-sage-dark">Comptes de démonstration</p>
        <div className="flex flex-wrap gap-2">
          {DEMO.map((d) => (
            <button key={d.label} type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={() => { setEmail(d.email); setPassword(d.pwd) }}>{d.label}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
