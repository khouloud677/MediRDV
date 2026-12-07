import { FormEvent, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import luxonPlugin from '@fullcalendar/luxon3'
import type { DateSelectArg, DatesSetArg, EventClickArg } from '@fullcalendar/core'
import { api, errorMessage } from '../../shared/api'
import { TZ, fmtDateTime, fmtTime, todayTunis, tunisToIso } from '../../shared/dates'
import { useToast } from '../../shared/toast'
import { ConfirmDialog, Modal, PageHeader, Spinner } from '../../shared/ui'
import type { Slot } from '../../shared/types'
import { Legend } from '../booking/SlotPicker'
import { useMyDoctor } from './useMyDoctor'

const DURATIONS = [15, 20, 30, 45, 60]

export default function Availability() {
  const me = useMyDoctor()
  const qc = useQueryClient()
  const toast = useToast()
  const [range, setRange] = useState<{ from: string; to: string } | null>(null)
  const [draft, setDraft] = useState<{ start: string; end: string } | null>(null)
  const [duration, setDuration] = useState(30)
  const [toDelete, setToDelete] = useState<Slot | null>(null)
  const [form, setForm] = useState({ date: todayTunis(), from: '09:00', to: '12:00' })

  const slots = useQuery({
    queryKey: ['slots', me.data?.id, range],
    enabled: !!me.data && !!range,
    queryFn: async () => (await api.get<Slot[]>(`/doctors/${me.data!.id}/slots`, { params: range })).data,
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ['slots'] })

  const create = useMutation({
    mutationFn: (b: { start: string; end: string; durationMinutes: number }) => api.post<Slot[]>('/slots/bulk', b),
    onSuccess: (r) => { toast(`${r.data.length} créneau(x) ajouté(s).`); setDraft(null); refresh() },
    onError: (e) => toast(errorMessage(e), 'error'),
  })
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/slots/${id}`),
    onSuccess: () => { toast('Créneau supprimé.'); setToDelete(null); refresh() },
    onError: (e) => { toast(errorMessage(e), 'error'); setToDelete(null); refresh() },
  })

  const events = useMemo(() => (slots.data ?? []).map((s) => s.status === 'BOOKED'
    ? { id: String(s.id), title: 'Réservé', start: s.startTime, end: s.endTime, backgroundColor: '#0B5D63', borderColor: '#0B5D63', extendedProps: { slot: s } }
    : { id: String(s.id), title: s.status === 'RESERVED' ? 'En cours…' : 'Libre', start: s.startTime, end: s.endTime,
        backgroundColor: '#E4F2E8', borderColor: '#4F9D69', textColor: '#25603C', extendedProps: { slot: s } }), [slots.data])

  const submitForm = (e: FormEvent) => {
    e.preventDefault()
    create.mutate({ start: tunisToIso(form.date, form.from), end: tunisToIso(form.date, form.to), durationMinutes: duration })
  }

  if (me.isLoading) return <Spinner />
  return (
    <>
      <PageHeader title="Disponibilités" subtitle="Sélectionnez une plage sur le calendrier, ou utilisez le formulaire. Cliquez sur un créneau libre pour le supprimer." />

      <form onSubmit={submitForm} className="card mb-6 grid items-end gap-4 p-5 sm:grid-cols-5">
        <label className="block"><span className="label">Date</span><input className="input" type="date" min={todayTunis()} required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        <label className="block"><span className="label">De</span><input className="input" type="time" required value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></label>
        <label className="block"><span className="label">À</span><input className="input" type="time" required value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></label>
        <label className="block"><span className="label">Durée</span>
          <select className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>{DURATIONS.map((d) => <option key={d} value={d}>{d} min</option>)}</select></label>
        <button className="btn-primary" disabled={create.isPending}>Ajouter</button>
      </form>

      <div className="card p-4">
        <FullCalendar plugins={[timeGridPlugin, interactionPlugin, luxonPlugin]} timeZone={TZ} locale="fr" firstDay={1}
          initialView="timeGridWeek" height="auto" allDaySlot={false} nowIndicator slotMinTime="07:00:00" slotMaxTime="20:00:00"
          selectable selectMirror slotDuration="00:15:00"
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'timeGridWeek,timeGridDay' }}
          buttonText={{ today: 'Aujourd’hui', week: 'Semaine', day: 'Jour' }}
          events={events}
          datesSet={(d: DatesSetArg) => setRange({ from: d.start.toISOString(), to: d.end.toISOString() })}
          select={(i: DateSelectArg) => setDraft({ start: new Date(i.startStr).toISOString(), end: new Date(i.endStr).toISOString() })}
          eventClick={(i: EventClickArg) => {
            const s = i.event.extendedProps.slot as Slot
            if (s.status === 'AVAILABLE') setToDelete(s); else toast('Seuls les créneaux libres peuvent être supprimés.', 'info')
          }} />
        <div className="mt-4"><Legend /></div>
      </div>

      {draft && (
        <Modal title="Ajouter des créneaux" onClose={() => setDraft(null)}>
          <p className="mb-4 text-muted">{fmtDateTime(draft.start)} → {fmtTime(draft.end)}</p>
          <label className="block"><span className="label">Durée d’un créneau</span>
            <select className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>{DURATIONS.map((d) => <option key={d} value={d}>{d} minutes</option>)}</select></label>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setDraft(null)}>Annuler</button>
            <button className="btn-primary" disabled={create.isPending} onClick={() => create.mutate({ ...draft, durationMinutes: duration })}>Créer les créneaux</button>
          </div>
        </Modal>
      )}
      {toDelete && (
        <ConfirmDialog title="Supprimer ce créneau ?" confirmLabel="Supprimer" busy={remove.isPending}
          text={`${fmtDateTime(toDelete.startTime)} – ${fmtTime(toDelete.endTime)}`}
          onConfirm={() => remove.mutate(toDelete.id)} onClose={() => setToDelete(null)} />
      )}
    </>
  )
}
