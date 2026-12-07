import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { api } from '../../shared/api'
import { dayKey, dayParts, fmtTime, inDaysIso, isPast, nowIso } from '../../shared/dates'
import { Spinner } from '../../shared/ui'
import type { Slot } from '../../shared/types'

export const useSlots = (doctorId: number) =>
  useQuery({
    queryKey: ['slots', doctorId],
    queryFn: async () =>
      (await api.get<Slot[]>(`/doctors/${doctorId}/slots`, { params: { from: nowIso(), to: inDaysIso(30) } })).data,
    refetchInterval: 20_000, // another patient may take a slot while we look at it
  })

export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted" aria-label="Légende">
      <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-slot-avail" />Disponible</li>
      <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-slot-off" />Indisponible</li>
      <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-slot-sel" />Sélectionné</li>
    </ul>
  )
}

/**
 * Date strip + slot chips. Only AVAILABLE slots are clickable, but this is a convenience:
 * appointment-service / doctor-service re-check availability atomically at confirmation time.
 */
export default function SlotPicker({ doctorId, selected, onSelect, excludeSlotId }:
  { doctorId: number; selected: Slot | null; onSelect: (s: Slot) => void; excludeSlotId?: number }) {
  const { data, isLoading } = useSlots(doctorId)
  const [day, setDay] = useState<string | null>(null)

  const byDay = useMemo(() => {
    const m = new Map<string, Slot[]>()
    for (const s of data ?? []) {
      if (isPast(s.startTime) || s.id === excludeSlotId) continue
      const k = dayKey(s.startTime)
      m.set(k, [...(m.get(k) ?? []), s])
    }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [data, excludeSlotId])

  useEffect(() => {
    if (!day || !byDay.some(([k]) => k === day)) {
      const first = byDay.find(([, l]) => l.some((s) => s.status === 'AVAILABLE')) ?? byDay[0]
      setDay(first ? first[0] : null)
    }
  }, [byDay, day])

  if (isLoading) return <Spinner label="Chargement des disponibilités…" />
  if (byDay.length === 0) return <p className="rounded-lg bg-paper p-4 text-muted">Ce médecin n’a pas encore publié de créneaux.</p>

  const slots = byDay.find(([k]) => k === day)?.[1] ?? []

  return (
    <div className="space-y-5">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2" role="tablist" aria-label="Jours">
        {byDay.map(([k, list]) => {
          const free = list.filter((s) => s.status === 'AVAILABLE').length
          const p = dayParts(list[0].startTime)
          const active = k === day
          return (
            <button key={k} role="tab" aria-selected={active} onClick={() => setDay(k)}
              className={`flex w-20 shrink-0 flex-col items-center rounded-xl border px-2 py-2.5 ${active ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:bg-paper'}`}>
              <span className="text-sm capitalize text-muted">{p.dow}</span>
              <span className="text-xl font-semibold">{p.day}</span>
              <span className="text-sm text-muted">{p.month}</span>
              <span className={`mt-1 text-xs font-medium ${free ? 'text-[#2F6E46]' : 'text-muted'}`}>{free ? `${free} libre${free > 1 ? 's' : ''}` : 'Complet'}</span>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {slots.map((s) => {
          const free = s.status === 'AVAILABLE'
          const isSel = selected?.id === s.id
          return (
            <button key={s.id} disabled={!free} aria-disabled={!free} aria-pressed={isSel} onClick={() => onSelect(s)}
              title={free ? undefined : 'Créneau indisponible'}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-base font-medium transition-colors ${
                isSel ? 'bg-slot-sel text-white'
                : free ? 'bg-slot-availSoft text-[#25603C] ring-1 ring-slot-avail/40 hover:bg-slot-avail hover:text-white'
                : 'cursor-not-allowed bg-slot-offSoft text-slot-off line-through'}`}>
              {isSel && <Check className="h-4 w-4" />}{fmtTime(s.startTime)}
            </button>
          )
        })}
      </div>
      <Legend />
    </div>
  )
}
