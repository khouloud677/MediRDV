import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { homeFor, useAuth } from '../../shared/auth'
import { errorMessage } from '../../shared/api'
import { ErrorBox } from '../../shared/ui'

export default function RegisterPage() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', role: 'PATIENT' as 'PATIENT' | 'DOCTOR' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try { nav(homeFor((await register(f)).role)) }
    catch (err) { setError(errorMessage(err)) }
    finally { setBusy(false) }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <h1 className="mb-6">Créer un compte</h1>
      <form onSubmit={submit} className="card space-y-4 p-6">
        {error && <ErrorBox text={error} />}
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Type de compte">
          {([['PATIENT', 'Je suis patient'], ['DOCTOR', 'Je suis médecin']] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={f.role === v} onClick={() => setF({ ...f, role: v })}
              className={`rounded-lg border px-3 py-2.5 font-medium ${f.role === v ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-white'}`}>{l}</button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Prénom</span><input className="input" required value={f.firstName} onChange={set('firstName')} /></label>
          <label className="block"><span className="label">Nom</span><input className="input" required value={f.lastName} onChange={set('lastName')} /></label>
        </div>
        <label className="block"><span className="label">Adresse e-mail</span><input className="input" type="email" required value={f.email} onChange={set('email')} /></label>
        <label className="block"><span className="label">Téléphone</span><input className="input" type="tel" value={f.phone} onChange={set('phone')} /></label>
        <label className="block"><span className="label">Mot de passe (6 caractères minimum)</span><input className="input" type="password" minLength={6} required value={f.password} onChange={set('password')} /></label>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Création…' : 'Créer mon compte'}</button>
        <p className="text-center text-sm text-muted">Déjà inscrit ? <Link className="font-medium text-brand hover:underline" to="/login">Se connecter</Link></p>
      </form>
    </div>
  )
}
