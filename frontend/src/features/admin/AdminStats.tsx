import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api'
import { ErrorBox, PageHeader, Spinner } from '../../shared/ui'
import type { Page, Doctor, Point, Stats, User } from '../../shared/types'

function Bars({ title, data, empty }: { title: string; data: Point[]; empty: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <section className="card p-5">
      <h2 className="mb-4 text-lg">{title}</h2>
      {!data.length ? <p className="text-muted">{empty}</p> : (
        <ul className="space-y-3">
          {data.map((d) => (
            <li key={d.label}>
              <div className="mb-1 flex justify-between text-sm"><span>{d.label}</span><span className="font-semibold">{d.value}</span></div>
              <div className="h-2.5 rounded-full bg-sage-soft"><div className="h-2.5 rounded-full bg-brand" style={{ width: `${(d.value / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function AdminStats() {
  const stats = useQuery({ queryKey: ['stats'], queryFn: async () => (await api.get<Stats>('/analytics/stats')).data, refetchInterval: 15_000 })
  const patients = useQuery({ queryKey: ['users', 'PATIENT'], queryFn: async () => (await api.get<User[]>('/auth/users', { params: { role: 'PATIENT' } })).data })
  const doctors = useQuery({ queryKey: ['doctors', 'all'], queryFn: async () => (await api.get<Page<Doctor>>('/doctors', { params: { size: 100 } })).data })

  const s = stats.data
  const cards = [
    { label: 'Rendez-vous créés', value: s?.created },
    { label: 'Annulations', value: s?.cancelled },
    { label: 'Déplacements', value: s?.rescheduled },
    { label: 'Patients inscrits', value: patients.data?.length },
    { label: 'Médecins', value: doctors.data?.totalElements },
  ]
  return (
    <>
      <PageHeader title="Statistiques" subtitle="Calculées en continu à partir du flux d’événements Kafka." />
      {stats.isLoading && <Spinner />}
      {stats.error && <ErrorBox text="Statistiques indisponibles. Vérifiez que analytics-service et Kafka sont démarrés." />}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card p-5"><p className="text-sm text-muted">{c.label}</p><p className="mt-1 text-3xl font-semibold">{c.value ?? '–'}</p></div>
        ))}
      </div>
      {s && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Bars title="Rendez-vous créés (14 derniers jours)" data={s.createdPerDay} empty="Aucune réservation récente." />
          <Bars title="Par spécialité" data={s.bySpecialty} empty="Aucune donnée." />
          <Bars title="Médecins les plus sollicités" data={s.topDoctors} empty="Aucune donnée." />
        </div>
      )}
    </>
  )
}
