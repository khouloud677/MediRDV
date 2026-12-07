import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import luxonPlugin from '@fullcalendar/luxon3'
import type { DatesSetArg, EventClickArg } from '@fullcalendar/core'
import { api } from '../../shared/api'
import { TZ, fmtDateTime } from '../../shared/dates'
import { Legend } from '../booking/SlotPicker'
import { Modal, PageHeader, Spinner } from '../../shared/ui'
import type { Appointment, Slot } from '../../shared/types'
import AppointmentCard from '../appointments/AppointmentCard'
import { useMyAppointments } from '../appointments/api'
import { useMyDoctor } from './useMyDoctor'

/** Daily / weekly / monthly agenda: confirmed appointments (teal) over the doctor's free slots (green). */
export default function DoctorCalendar() {
  const me = useMyDoctor()
  const appts = useMyAppointments()
  const [range, setRange] = useState<{ from: string; to: string } | null>(null)
  const [selected, setSelected] = useState<Appointment | null>(null)

  const slots = useQuery({
    queryKey: ['slots', me.data?.id, range],
    enabled: !!me.data && !!range,
    queryFn: async () => (await api.get<Slot[]>(`/doctors/${me.data!.id}/slots`, { params: range })).data,
  })

  const events = useMemo(() => {
    const a = (appts.data ?? []).filter((x) => x.status === 'CONFIRMED').map((x) => ({
      id: `a${x.id}`, title: x.patientName, start: x.startTime, end: x.endTime,
      backgroundColor: '#0B5D63', borderColor: '#0B5D63', extendedProps: { appt: x },
    }))
    const s = (slots.data ?? []).filter((x) => x.status === 'AVAILABLE').map((x) => ({
      id: `s${x.id}`, title: 'Libre', start: x.startTime, end: x.endTime,
      backgroundColor: '#E4F2E8', borderColor: '#4F9D69', textColor: '#25603C',
    }))
    return [...s, ...a]
  }, [appts.data, slots.data])

  if (me.isLoading) return <Spinner />

  return (
    <>
      <PageHeader title="Calendrier" subtitle="Vos rendez-vous confirmés et vos créneaux encore libres." />
      <div className="card p-4">
        <FullCalendar plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, luxonPlugin]} timeZone={TZ} locale="fr" firstDay={1}
          initialView="timeGridWeek" height="auto" allDaySlot={false} nowIndicator slotMinTime="07:00:00" slotMaxTime="20:00:00"
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
          buttonText={{ today: 'Aujourd’hui', month: 'Mois', week: 'Semaine', day: 'Jour' }}
          events={events}
          datesSet={(d: DatesSetArg) => setRange({ from: d.start.toISOString(), to: d.end.toISOString() })}
          eventClick={(i: EventClickArg) => { const ap = i.event.extendedProps.appt as Appointment | undefined; if (ap) setSelected(ap) }} />
        <div className="mt-4"><Legend /><p className="mt-2 text-sm text-muted"><span className="mr-2 inline-block h-3.5 w-3.5 rounded bg-brand align-middle" />Rendez-vous confirmé</p></div>
      </div>
      {selected && (
        <Modal title="Rendez-vous" onClose={() => setSelected(null)} wide>
          <p className="mb-4 text-muted">{fmtDateTime(selected.startTime)}</p>
          <AppointmentCard appt={selected} viewer="DOCTOR" />
        </Modal>
      )}
    </>
  )
}
