import { useMemo } from 'react'
import { Mail } from 'lucide-react'
import { fmtDate } from '../../shared/dates'
import { Empty, Initials, PageHeader, Spinner } from '../../shared/ui'
import { useMyAppointments } from '../appointments/api'

/** Patient information, restricted by construction to patients who have an appointment with this doctor. */
export default function DoctorPatients() {
  const { data, isLoading } = useMyAppointments()
  const patients = useMemo(() => {
    const m = new Map<number, { id: number; name: string; email: string; visits: number; last?: string; next?: string }>()
    const now = new Date().toISOString()
    for (const a of data ?? []) {
      if (a.status === 'CANCELLED') continue
      const p = m.get(a.patientId) ?? { id: a.patientId, name: a.patientName, email: a.patientEmail, visits: 0 }
      if (a.status === 'COMPLETED' || a.startTime < now) { p.visits++; if (!p.last || a.startTime > p.last) p.last = a.startTime }
      else if (!p.next || a.startTime < p.next) p.next = a.startTime
      m.set(a.patientId, p)
    }
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [data])

  return (
    <>
      <PageHeader title="Patients" subtitle="Les patients qui ont pris rendez-vous avec vous." />
      {isLoading ? <Spinner /> : !patients.length ? <Empty title="Aucun patient pour l’instant" /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {patients.map((p) => (
            <div key={p.id} className="card flex items-start gap-4 p-5">
              <Initials name={p.name} />
              <div className="min-w-0">
                <p className="font-semibold">{p.name}</p>
                <p className="flex items-center gap-1.5 text-sm text-muted"><Mail className="h-4 w-4" />{p.email}</p>
                <p className="mt-2 text-sm">{p.visits} consultation{p.visits > 1 ? 's' : ''}{p.last && <> · dernière le {fmtDate(p.last)}</>}</p>
                {p.next && <p className="text-sm text-brand">Prochain rendez-vous : {fmtDate(p.next)}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
