import { useMutation, useQueryClient } from '@tanstack/react-query'
import { BellRing } from 'lucide-react'
import { api } from '../../shared/api'
import { fmtDateTime } from '../../shared/dates'
import { Empty, PageHeader, Spinner } from '../../shared/ui'
import { useNotificationList } from './useNotifications'

export default function NotificationsPage() {
  const { data, isLoading } = useNotificationList()
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['notifications'] })
  const readOne = useMutation({ mutationFn: (id: number) => api.post(`/notifications/${id}/read`), onSuccess: refresh })
  const readAll = useMutation({ mutationFn: () => api.post('/notifications/read-all'), onSuccess: refresh })
  const unread = (data ?? []).filter((n) => !n.read).length

  return (
    <>
      <PageHeader title="Notifications" subtitle="Vos rendez-vous, en temps réel."
        action={unread > 0 ? <button className="btn-ghost" onClick={() => readAll.mutate()}>Tout marquer comme lu</button> : undefined} />
      {isLoading ? <Spinner /> : !data?.length ? (
        <Empty title="Aucune notification" hint="Vous serez averti ici dès qu’un rendez-vous est créé, annulé ou déplacé." />
      ) : (
        <ul className="card divide-y divide-line">
          {data.map((n) => (
            <li key={n.id} className={`flex items-start gap-4 p-4 ${n.read ? '' : 'bg-brand-soft/50'}`}>
              <BellRing className={`mt-0.5 h-5 w-5 shrink-0 ${n.read ? 'text-muted' : 'text-brand'}`} />
              <div className="flex-1">
                <p>{n.message}</p>
                <p className="mt-1 text-sm text-muted">{fmtDateTime(n.createdAt)}</p>
              </div>
              {!n.read && <button className="text-sm font-medium text-brand hover:underline" onClick={() => readOne.mutate(n.id)}>Marquer comme lu</button>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
