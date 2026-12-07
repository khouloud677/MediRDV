import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../shared/api'
import { useToast } from '../../shared/toast'
import { ConfirmDialog, PageHeader, Spinner } from '../../shared/ui'
import type { Doctor, Page, User } from '../../shared/types'

export default function AdminDoctors() {
  const qc = useQueryClient()
  const toast = useToast()
  const [del, setDel] = useState<Doctor | null>(null)
  const users = useQuery({ queryKey: ['users', 'DOCTOR'], queryFn: async () => (await api.get<User[]>('/auth/users', { params: { role: 'DOCTOR' } })).data })
  const docs = useQuery({ queryKey: ['doctors', 'all'], queryFn: async () => (await api.get<Page<Doctor>>('/doctors', { params: { size: 100 } })).data })

  const toggle = useMutation({
    mutationFn: (u: User) => api.patch(`/auth/users/${u.id}/enabled`, { enabled: !u.enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users', 'DOCTOR'] }),
    onError: (e) => toast(errorMessage(e), 'error'),
  })
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/doctors/${id}`),
    onSuccess: () => { toast('Profil supprimé.'); setDel(null); qc.invalidateQueries({ queryKey: ['doctors'] }) },
    onError: (e) => { toast(errorMessage(e), 'error'); setDel(null) },
  })

  const byUser = new Map((docs.data?.content ?? []).map((d) => [d.userId, d]))
  if (users.isLoading || docs.isLoading) return <Spinner />

  return (
    <>
      <PageHeader title="Médecins" subtitle="Comptes médecins et profils professionnels." />
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-line bg-paper"><tr><th className="table-th">Nom</th><th className="table-th">Spécialité</th><th className="table-th">Ville</th><th className="table-th">E-mail</th><th className="table-th">Compte</th><th className="table-th" /></tr></thead>
          <tbody className="divide-y divide-line">
            {users.data?.map((u) => {
              const d = byUser.get(u.id)
              return (
                <tr key={u.id}>
                  <td className="table-td font-medium">{d?.name ?? `${u.firstName} ${u.lastName}`}</td>
                  <td className="table-td">{d?.specialtyName ?? <span className="text-muted">Non renseignée</span>}</td>
                  <td className="table-td">{d?.city ?? '–'}</td>
                  <td className="table-td text-muted">{u.email}</td>
                  <td className="table-td"><button onClick={() => toggle.mutate(u)} className={`rounded-full px-3 py-1 text-sm font-medium ${u.enabled ? 'bg-brand-soft text-brand' : 'bg-red-50 text-red-700'}`}>{u.enabled ? 'Actif' : 'Désactivé'}</button></td>
                  <td className="table-td text-right">{d && <button className="text-sm font-medium text-red-700 hover:underline" onClick={() => setDel(d)}>Supprimer le profil</button>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {del && <ConfirmDialog title="Supprimer ce profil ?" confirmLabel="Supprimer" busy={remove.isPending}
        text={`${del.name} n’apparaîtra plus dans la recherche. Le compte reste actif.`} onConfirm={() => remove.mutate(del.id)} onClose={() => setDel(null)} />}
    </>
  )
}
