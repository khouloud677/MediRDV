import { FormEvent, useState } from 'react'
import { api, errorMessage } from '../../shared/api'
import { useAuth } from '../../shared/auth'
import { useToast } from '../../shared/toast'
import { ErrorBox, PageHeader } from '../../shared/ui'
import type { User } from '../../shared/types'

/** Personal profile (auth-service). Used by patients and, as the first card, by doctors. */
export function PersonalForm() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ firstName: user!.firstName, lastName: user!.lastName, phone: user!.phone ?? '', birthDate: user!.birthDate ?? '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const r = await api.put<User>('/auth/me', { ...f, birthDate: f.birthDate || null })
      setUser(r.data); toast('Profil mis à jour.')
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <h2>Informations personnelles</h2>
      {error && <ErrorBox text={error} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label">Prénom</span><input className="input" required value={f.firstName} onChange={set('firstName')} /></label>
        <label className="block"><span className="label">Nom</span><input className="input" required value={f.lastName} onChange={set('lastName')} /></label>
        <label className="block"><span className="label">Téléphone</span><input className="input" type="tel" value={f.phone} onChange={set('phone')} /></label>
        <label className="block"><span className="label">Date de naissance</span><input className="input" type="date" value={f.birthDate} onChange={set('birthDate')} /></label>
      </div>
      <label className="block"><span className="label">Adresse e-mail</span><input className="input bg-paper" value={user!.email} disabled /></label>
      <div className="flex justify-end"><button className="btn-primary" disabled={busy}>Enregistrer</button></div>
    </form>
  )
}

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Mon profil" subtitle="Ces informations sont visibles par vos médecins." />
      <div className="max-w-2xl"><PersonalForm /></div>
    </>
  )
}
