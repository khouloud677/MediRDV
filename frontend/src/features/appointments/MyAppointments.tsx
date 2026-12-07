import { useState } from 'react'
import { Link } from 'react-router-dom'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import listPlugin from '@fullcalendar/list'
import luxonPlugin from '@fullcalendar/luxon3'
import { List, CalendarDays } from 'lucide-react'
import { TZ } from '../../shared/dates'
import { Empty, ErrorBox, PageHeader, Spinner } from '../../shared/ui'
import type { Role } from '../../shared/types'
import AppointmentCard from './AppointmentCard'
import { history, upcoming, useMyAppointments } from './api'

/** Patient (upcoming / history) and doctor (upcoming / history) appointment lists. */
export default function MyAppointments({ mode, viewer }: { mode: 'upcoming' | 'history'; viewer: Role }) {
  const { data, isLoading, error } = useMyAppointments()
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const list = data ? (mode === 'upcoming' ? upcoming(data) : history(data)) : []
  const title = mode === 'upcoming' ? (viewer === 'PATIENT' ? 'Mes rendez-vous' : 'Rendez-vous à venir') : 'Historique'

  return (
    <>
      <PageHeader title={title}
        subtitle={mode === 'upcoming' ? 'Annulez ou déplacez un rendez-vous jusqu’à 24 h avant.' : 'Rendez-vous passés et annulés.'}
        action={mode === 'upcoming' && (
          <div className="flex rounded-lg border border-line bg-white p-1" role="group" aria-label="Affichage">
            <button onClick={() => setView('list')} aria-pressed={view === 'list'} className={`btn px-3 py-1.5 ${view === 'list' ? 'bg-brand text-white' : ''}`}><List className="h-4 w-4" />Liste</button>
            <button onClick={() => setView('calendar')} aria-pressed={view === 'calendar'} className={`btn px-3 py-1.5 ${view === 'calendar' ? 'bg-brand text-white' : ''}`}><CalendarDays className="h-4 w-4" />Calendrier</button>
          </div>
        )} />
      {isLoading && <Spinner />}
      {error && <ErrorBox text="Impossible de charger vos rendez-vous." />}
      {data && list.length === 0 && (
        <Empty title={mode === 'upcoming' ? 'Aucun rendez-vous à venir' : 'Aucun rendez-vous dans l’historique'}
          hint={viewer === 'PATIENT' && mode === 'upcoming' ? 'Réservez votre prochaine consultation en quelques clics.' : undefined}
          action={viewer === 'PATIENT' && mode === 'upcoming' ? <Link to="/patient/book" className="btn-primary">Prendre un rendez-vous</Link> : undefined} />
      )}
      {data && list.length > 0 && (view === 'list' || mode === 'history' ? (
        <div className="space-y-3">{list.map((a) => <AppointmentCard key={a.id} appt={a} viewer={viewer} />)}</div>
      ) : (
        <div className="card p-4">
          <FullCalendar plugins={[dayGridPlugin, listPlugin, luxonPlugin]} timeZone={TZ} locale="fr" firstDay={1}
            initialView="dayGridMonth" height="auto"
            headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,listMonth' }}
            buttonText={{ today: 'Aujourd’hui', month: 'Mois', list: 'Liste' }}
            eventColor="#0B5D63"
            events={list.map((a) => ({ id: String(a.id), title: `${a.status === 'CONFIRMED' ? '✓ ' : ''}${viewer === 'DOCTOR' ? a.patientName : a.doctorName}`, start: a.startTime, end: a.endTime }))} />
        </div>
      ))}
    </>
  )
}
