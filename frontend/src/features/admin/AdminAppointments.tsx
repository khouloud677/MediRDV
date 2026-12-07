import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../shared/api'
import { fmtDateTime } from '../../shared/dates'
import { useToast } from '../../shared/toast'
import { Empty, PageHeader, Spinner, StatusBadge } from '../../shared/ui'
import type { Appointment, AppointmentStatus, Page } from '../../shared/types'

const FILTERS: Array<[string, string]> = [['', 'Tous'], ['CONFIRMED', 'Confirmés'], ['COMPLETED', 'Terminés'], ['CANCELLED', 'Annulés']]

export default function AdminAppointments() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const qc = useQueryClient()
  const toast = useToast()
  const { data, isLoading } = useQuery({
    queryKey: ['appointments', 'admin', status, page],
    queryFn: async () => (await api.get<Page<Appointment>>('/appointments/admin', { params: { status: status || undefined, page, size: 15 } })).data,
  })
  const cancel = useMutation({
    mutationFn: (id: number) => api.post(`/appointments/${id}/cancel`),
    onSuccess: () => { toast('Rendez-vous annulé.'); qc.invalidateQueries({ queryKey: ['appointments'] }) },
    onError: (e) => toast(errorMessage(e), 'error'),
  })
  const pages = data ? Math.max(1, Math.ceil(data.totalElements / data.size)) : 1

  return (
    <>
      <PageHeader title="Rendez-vous" subtitle="Suivi de tous les rendez-vous de la plateforme." />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtrer par statut">
        {FILTERS.map(([v, l]) => (
          <button key={v} onClick={() => { setStatus(v); setPage(0) }} aria-pressed={status === v}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${status === v ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`}>{l}</button>
        ))}
      </div>
      {isLoading ? <Spinner /> : !data?.content.length ? <Empty title="Aucun rendez-vous" /> : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line bg-paper"><tr><th className="table-th">Date</th><th className="table-th">Patient</th><th className="table-th">Médecin</th><th className="table-th">Statut</th><th className="table-th" /></tr></thead>
              <tbody className="divide-y divide-line">
                {data.content.map((a) => (
                  <tr key={a.id}>
                    <td className="table-td whitespace-nowrap capitalize">{fmtDateTime(a.startTime)}</td>
                    <td className="table-td">{a.patientName}</td>
                    <td className="table-td">{a.doctorName}<span className="block text-sm text-muted">{a.specialty}</span></td>
                    <td className="table-td"><StatusBadge status={a.status as AppointmentStatus} /></td>
                    <td className="table-td text-right">{a.status === 'CONFIRMED' && <button className="text-sm font-medium text-red-700 hover:underline" onClick={() => cancel.mutate(a.id)}>Annuler</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-muted">
            <span>{data.totalElements} rendez-vous · page {page + 1}/{pages}</span>
            <div className="flex gap-2">
              <button className="btn-ghost px-3 py-1.5" disabled={page === 0} onClick={() => setPage(page - 1)}>Précédent</button>
              <button className="btn-ghost px-3 py-1.5" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Suivant</button>
            </div>
          </div>
        </>
      )}
    </>
  )
}
