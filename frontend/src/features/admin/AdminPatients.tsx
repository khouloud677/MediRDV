import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../shared/api'
import { fmtDate } from '../../shared/dates'
import { useToast } from '../../shared/toast'
import { Empty, PageHeader, Spinner } from '../../shared/ui'
import type { User } from '../../shared/types'

export default function AdminPatients() {
  const qc = useQueryClient()
  const toast = useToast()
  const { data, isLoading } = useQuery({ queryKey: ['users', 'PATIENT'], queryFn: async () => (await api.get<User[]>('/auth/users', { params: { role: 'PATIENT' } })).data })
  const toggle = useMutation({
    mutationFn: (u: User) => api.patch(`/auth/users/${u.id}/enabled`, { enabled: !u.enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users', 'PATIENT'] }),
    onError: (e) => toast(errorMessage(e), 'error'),
  })
  if (isLoading) return <Spinner />
  return (
    <>
      <PageHeader title="Patients" subtitle={`${data?.length ?? 0} compte(s) patient.`} />
      {!data?.length ? <Empty title="Aucun patient inscrit" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-line bg-paper"><tr><th className="table-th">Nom</th><th className="table-th">E-mail</th><th className="table-th">Téléphone</th><th className="table-th">Inscrit le</th><th className="table-th">Compte</th></tr></thead>
            <tbody className="divide-y divide-line">
              {data.map((u) => (
                <tr key={u.id}>
                  <td className="table-td font-medium">{u.firstName} {u.lastName}</td>
                  <td className="table-td text-muted">{u.email}</td>
                  <td className="table-td">{u.phone ?? '–'}</td>
                  <td className="table-td">{fmtDate(u.createdAt)}</td>
                  <td className="table-td"><button onClick={() => toggle.mutate(u)} className={`rounded-full px-3 py-1 text-sm font-medium ${u.enabled ? 'bg-brand-soft text-brand' : 'bg-red-50 text-red-700'}`}>{u.enabled ? 'Actif' : 'Désactivé'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
