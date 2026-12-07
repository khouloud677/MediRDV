import { Link } from 'react-router-dom'
import { CalendarPlus, MapPin } from 'lucide-react'
import { useAuth } from '../../shared/auth'
import { fmtDate, fmtDateTime, fmtTime } from '../../shared/dates'
import { Empty, Spinner } from '../../shared/ui'
import { useNotificationList } from '../notifications/useNotifications'
import AppointmentCard from './AppointmentCard'
import { upcoming, useMyAppointments } from './api'

export default function PatientDashboard() {
  const { user } = useAuth()
  const { data, isLoading } = useMyAppointments()
  const notifs = useNotificationList()
  const list = data ? upcoming(data) : []
  const next = list[0]

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Bonjour, {user!.firstName}</h1>
          <p className="mt-1 text-muted">Voici l’essentiel de votre suivi médical.</p>
        </div>
        <Link to="/patient/book" className="btn-primary"><CalendarPlus className="h-5 w-5" />Prendre un rendez-vous</Link>
      </div>

      {isLoading ? <Spinner /> : next ? (
        <section aria-labelledby="next">
          <h2 id="next" className="mb-3">Prochain rendez-vous</h2>
          <div className="card flex flex-col gap-6 border-brand/30 bg-brand p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-white/75">{next.specialty}</p>
              <p className="text-xl font-semibold text-white">{next.doctorName}</p>
              <p className="mt-2 capitalize text-white/90">{fmtDate(next.startTime)}</p>
              <p className="flex items-center gap-1.5 text-white/90"><MapPin className="h-4 w-4" />{[next.address, next.city].filter(Boolean).join(', ')}</p>
            </div>
            <p className="text-4xl font-semibold">{fmtTime(next.startTime)}</p>
          </div>
        </section>
      ) : (
        <Empty title="Aucun rendez-vous à venir" hint="Trouvez un médecin et réservez un créneau." action={<Link to="/patient/book" className="btn-primary">Prendre un rendez-vous</Link>} />
      )}

      {list.length > 1 && (
        <section aria-labelledby="up">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="up">À venir</h2>
            <Link to="/patient/appointments" className="text-sm font-medium text-brand hover:underline">Tout voir</Link>
          </div>
          <div className="space-y-3">{list.slice(1, 4).map((a) => <AppointmentCard key={a.id} appt={a} viewer="PATIENT" />)}</div>
        </section>
      )}

      <section aria-labelledby="nt">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="nt">Notifications récentes</h2>
          <Link to="/patient/notifications" className="text-sm font-medium text-brand hover:underline">Tout voir</Link>
        </div>
        {!notifs.data?.length ? <p className="text-muted">Rien de nouveau pour l’instant.</p> : (
          <ul className="card divide-y divide-line">
            {notifs.data.slice(0, 3).map((n) => (
              <li key={n.id} className="flex items-start gap-3 p-4">
                <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-line' : 'bg-brand'}`} />
                <div><p>{n.message}</p><p className="text-sm text-muted">{fmtDateTime(n.createdAt)}</p></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
