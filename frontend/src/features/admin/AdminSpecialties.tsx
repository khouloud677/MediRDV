import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import { api, errorMessage } from '../../shared/api'
import { useToast } from '../../shared/toast'
import { PageHeader, Spinner } from '../../shared/ui'
import type { Specialty } from '../../shared/types'

export default function AdminSpecialties() {
  const qc = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState('')
  const [edit, setEdit] = useState<{ id: number; name: string } | null>(null)
  const { data, isLoading } = useQuery({ queryKey: ['specialties'], queryFn: async () => (await api.get<Specialty[]>('/specialties')).data })
  const done = (msg: string) => () => { toast(msg); qc.invalidateQueries({ queryKey: ['specialties'] }) }
  const onError = (e: unknown) => toast(errorMessage(e), 'error')

  const add = useMutation({ mutationFn: () => api.post('/specialties', { name }), onSuccess: () => { done('Spécialité ajoutée.')(); setName('') }, onError })
  const rename = useMutation({ mutationFn: () => api.put(`/specialties/${edit!.id}`, { name: edit!.name }), onSuccess: () => { done('Spécialité renommée.')(); setEdit(null) }, onError })
  const remove = useMutation({ mutationFn: (id: number) => api.delete(`/specialties/${id}`), onSuccess: done('Spécialité supprimée.'), onError })

  const submit = (e: FormEvent) => { e.preventDefault(); add.mutate() }
  if (isLoading) return <Spinner />
  return (
    <>
      <PageHeader title="Spécialités" />
      <form onSubmit={submit} className="card mb-6 flex max-w-xl gap-3 p-4">
        <input className="input" required placeholder="Nouvelle spécialité" value={name} onChange={(e) => setName(e.target.value)} aria-label="Nouvelle spécialité" />
        <button className="btn-primary shrink-0" disabled={add.isPending}>Ajouter</button>
      </form>
      <ul className="card max-w-xl divide-y divide-line">
        {data?.map((s) => (
          <li key={s.id} className="flex items-center gap-2 p-3">
            {edit?.id === s.id ? (
              <>
                <input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Nom" />
                <button className="rounded-lg p-2 text-brand hover:bg-brand-soft" onClick={() => rename.mutate()} aria-label="Valider"><Check className="h-5 w-5" /></button>
                <button className="rounded-lg p-2 text-muted hover:bg-paper" onClick={() => setEdit(null)} aria-label="Annuler"><X className="h-5 w-5" /></button>
              </>
            ) : (
              <>
                <span className="flex-1 px-1">{s.name}</span>
                <button className="rounded-lg p-2 text-muted hover:bg-paper" onClick={() => setEdit(s)} aria-label={`Renommer ${s.name}`}><Pencil className="h-5 w-5" /></button>
                <button className="rounded-lg p-2 text-red-700 hover:bg-red-50" onClick={() => remove.mutate(s.id)} aria-label={`Supprimer ${s.name}`}><Trash2 className="h-5 w-5" /></button>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
