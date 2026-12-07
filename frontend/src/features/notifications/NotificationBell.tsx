import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api'
import { fmtDateTime } from '../../shared/dates'
import { useNotificationList } from './useNotifications'

export default function NotificationBell({ basePath }: { basePath: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { data = [] } = useNotificationList()
  const qc = useQueryClient()
  const unread = data.filter((n) => !n.read).length
  const readAll = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })

  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-label={`Notifications${unread ? `, ${unread} non lues` : ''}`}
              className="relative rounded-lg border border-line bg-white p-2.5 text-ink hover:bg-paper">
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-semibold text-white">{unread}</span>
        )}
      </button>
      {open && (
        <div className="card absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] p-2 shadow-pop">
          <div className="flex items-center justify-between px-3 py-2">
            <p className="font-semibold">Notifications</p>
            {unread > 0 && <button className="text-sm text-brand hover:underline" onClick={() => readAll.mutate()}>Tout marquer comme lu</button>}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {data.slice(0, 6).map((n) => (
              <li key={n.id} className={`rounded-lg px-3 py-2.5 ${n.read ? '' : 'bg-brand-soft/60'}`}>
                <p className="text-sm">{n.message}</p>
                <p className="mt-0.5 text-sm text-muted">{fmtDateTime(n.createdAt)}</p>
              </li>
            ))}
            {data.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">Aucune notification pour l’instant.</li>}
          </ul>
          <Link to={`${basePath}/notifications`} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-center text-sm font-medium text-brand hover:bg-paper">Voir tout</Link>
        </div>
      )}
    </div>
  )
}
