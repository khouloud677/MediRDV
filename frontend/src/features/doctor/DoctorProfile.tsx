import { FormEvent, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../shared/api'
import { useToast } from '../../shared/toast'
import { PageHeader, Spinner } from '../../shared/ui'
import type { Specialty } from '../../shared/types'
import { PersonalForm } from '../profile/ProfilePage'
import { useMyDoctor } from './useMyDoctor'

export default function DoctorProfile() {
  const me = useMyDoctor()
  const toast = useToast()
  const qc = useQueryClient()
  const specialties = useQuery({ queryKey: ['specialties'], queryFn: async () => (await api.get<Specialty[]>('/specialties')).data })
  const [f, setF] = useState({ name: '', specialtyId: 0, address: '', city: '', phone: '', feeTnd: '', bio: '' })

  useEffect(() => {
    const d = me.data
    if (d) setF({ name: d.name, specialtyId: d.specialtyId ?? 0, address: d.address ?? '', city: d.city ?? '', phone: d.phone ?? '', feeTnd: d.feeTnd?.toString() ?? '', bio: d.bio ?? '' })
  }, [me.data])

  const save = useMutation({
    mutationFn: () => api.put('/doctors/me', { ...f, specialtyId: f.specialtyId || null, feeTnd: f.feeTnd === '' ? null : Number(f.feeTnd) }),
    onSuccess: () => { toast('Profil professionnel enregistré.'); qc.invalidateQueries({ queryKey: ['doctor', 'me'] }) },
    onError: (e) => toast(errorMessage(e), 'error'),
  })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate() }

  if (me.isLoading) return <Spinner />
  return (
    <>
      <PageHeader title="Mon profil" subtitle="Les patients voient votre profil professionnel avant de réserver." />
      <div className="max-w-2xl space-y-6">
        <form onSubmit={submit} className="card space-y-4 p-6">
          <h2>Profil professionnel</h2>
          <label className="block"><span className="label">Nom affiché</span><input className="input" required value={f.name} onChange={set('name')} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="label">Spécialité</span>
              <select className="input" value={f.specialtyId} onChange={(e) => setF({ ...f, specialtyId: Number(e.target.value) })}>
                <option value={0}>— Choisir —</option>
                {specialties.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select></label>
            <label className="block"><span className="label">Tarif de consultation (TND)</span><input className="input" type="number" min={0} value={f.feeTnd} onChange={set('feeTnd')} /></label>
            <label className="block"><span className="label">Adresse du cabinet</span><input className="input" value={f.address} onChange={set('address')} /></label>
            <label className="block"><span className="label">Ville</span><input className="input" value={f.city} onChange={set('city')} /></label>
            <label className="block"><span className="label">Téléphone du cabinet</span><input className="input" value={f.phone} onChange={set('phone')} /></label>
          </div>
          <label className="block"><span className="label">Présentation</span><textarea className="input min-h-28" maxLength={1000} value={f.bio} onChange={set('bio')} /></label>
          <div className="flex justify-end"><button className="btn-primary" disabled={save.isPending}>Enregistrer</button></div>
        </form>
        <PersonalForm />
      </div>
    </>
  )
}
