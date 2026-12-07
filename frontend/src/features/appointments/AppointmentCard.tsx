import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, MapPin, UserRound, XCircle } from 'lucide-react'
import { api, errorMessage } from '../../shared/api'
import { dayParts, fmtDate, fmtTime } from '../../shared/dates'
import { useToast } from '../../shared/toast'
import { ConfirmDialog, Modal, StatusBadge } from '../../shared/ui'
import type { Appointment, Role, Slot } from '../../shared/types'
import SlotPicker from '../booking/SlotPicker'
import { hoursUntil, isUpcoming } from './api'

function RescheduleDialog({ appt, onClose }: { appt: Appointment; onClose: () => void }) {
  const [slot, setSlot] = useState<Slot | null>(null)
  const qc = useQueryClient()
  const toast = useToast()
  const m = useMutation({
    mutationFn: () => api.post(`/appointments/${appt.id}/reschedule`, { newSlotId: slot!.id }),
    onSuccess: () => { toast('Rendez-vous déplacé.'); qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['slots'] }); onClose() },
    onError: (e) => { toast(errorMessage(e), 'error'); qc.invalidateQueries({ queryKey: ['slots'] }); setSlot(null) },
  })
  return (
    <Modal title="Déplacer le rendez-vous" onClose={onClose} wide>
      <p className="mb-4 text-muted">Votre rendez-vous actuel est conservé tant que le nouveau créneau n’est pas confirmé.</p>
      <SlotPicker doctorId={appt.doctorId} selected={slot} onSelect={setSlot} excludeSlotId={appt.slotId} />
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Annuler</button>
        <button className="btn-primary" disabled={!slot || m.isPending} onClick={() => m.mutate()}>Confirmer le déplacement</button>
      </div>
    </Modal>
  )
}

export default function AppointmentCard({ appt, viewer }: { appt: Appointment; viewer: Role }) {
  const [dialog, setDialog] = useState<'cancel' | 'move' | null>(null)
  const qc = useQueryClient()
  const toast = useToast()
  const upcoming = isUpcoming(appt)
  const p = dayParts(appt.startTime)

  const cancel = useMutation({
    mutationFn: () => api.post(`/appointments/${appt.id}/cancel`),
    onSuccess: () => { toast('Rendez-vous annulé.'); qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['slots'] }); setDialog(null) },
    onError: (e) => { toast(errorMessage(e), 'error'); setDialog(null) },
  })

  const tooLate = viewer === 'PATIENT' && hoursUntil(appt) < 24

  return (
    <article className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-soft text-brand" aria-hidden>
        <span className="text-xs capitalize">{p.month}</span><span className="text-2xl font-semibold leading-none">{p.day}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg">{viewer === 'DOCTOR' ? appt.patientName : appt.doctorName}</h3>
          <StatusBadge status={appt.status} />
        </div>
        <p className="mt-0.5 capitalize text-muted">{fmtDate(appt.startTime)} · {fmtTime(appt.startTime)} – {fmtTime(appt.endTime)}</p>
        {viewer === 'DOCTOR' ? (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><UserRound className="h-4 w-4" />{appt.patientEmail}</p>
        ) : (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><MapPin className="h-4 w-4" />{appt.specialty} · {[appt.address, appt.city].filter(Boolean).join(', ')}</p>
        )}
        {upcoming && tooLate && <p className="mt-1 text-sm text-amber-700">Modification impossible à moins de 24 h du rendez-vous.</p>}
      </div>
      {upcoming && (
        <div className="flex flex-wrap gap-2">
          {viewer === 'PATIENT' && <button className="btn-ghost" disabled={tooLate} onClick={() => setDialog('move')}><CalendarClock className="h-4 w-4" />Déplacer</button>}
          <button className="btn-danger" disabled={tooLate} onClick={() => setDialog('cancel')}><XCircle className="h-4 w-4" />Annuler</button>
        </div>
      )}
      {dialog === 'cancel' && (
        <ConfirmDialog title="Annuler ce rendez-vous ?" confirmLabel="Annuler le rendez-vous" busy={cancel.isPending}
          text={`${fmtDate(appt.startTime)} à ${fmtTime(appt.startTime)}. Le créneau sera à nouveau proposé aux autres patients.`}
          onConfirm={() => cancel.mutate()} onClose={() => setDialog(null)} />
      )}
      {dialog === 'move' && <RescheduleDialog appt={appt} onClose={() => setDialog(null)} />}
    </article>
  )
}
