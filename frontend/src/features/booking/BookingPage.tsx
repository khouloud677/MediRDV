import { useDeferredValue, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Banknote, Check, MapPin, Phone, Search } from 'lucide-react'
import { api, errorMessage } from '../../shared/api'
import { fmtDateTime, fmtTime } from '../../shared/dates'
import { useToast } from '../../shared/toast'
import { Empty, Initials, PageHeader, Spinner } from '../../shared/ui'
import type { Appointment, Doctor, Page, Slot, Specialty } from '../../shared/types'
import SlotPicker from './SlotPicker'

const STEPS = ['Médecin', 'Profil', 'Créneau', 'Confirmation']

function Stepper({ step }: { step: number }) {
  return (
    <ol className="mb-8 flex items-center gap-2 overflow-x-auto" aria-label="Étapes de réservation">
      {STEPS.map((l, i) => (
        <li key={l} className="flex items-center gap-2" aria-current={i + 1 === step ? 'step' : undefined}>
          <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
            i + 1 < step ? 'bg-brand text-white' : i + 1 === step ? 'bg-brand-soft text-brand ring-2 ring-brand' : 'bg-white text-muted ring-1 ring-line'}`}>
            {i + 1 < step ? <Check className="h-4 w-4" /> : i + 1}
          </span>
          <span className={`whitespace-nowrap text-sm ${i + 1 === step ? 'font-semibold' : 'text-muted'}`}>{l}</span>
          {i < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-line" />}
        </li>
      ))}
    </ol>
  )
}

export default function BookingPage() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const [step, setStep] = useState(1)
  const [q, setQ] = useState(params.get('q') ?? '')
  const [specialtyId, setSpecialtyId] = useState(0)
  const [city, setCity] = useState('')
  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const idemKey = useRef(crypto.randomUUID())

  const dq = useDeferredValue(q), dc = useDeferredValue(city)
  const specialties = useQuery({ queryKey: ['specialties'], queryFn: async () => (await api.get<Specialty[]>('/specialties')).data })
  const doctors = useQuery({
    queryKey: ['doctors', dq, specialtyId, dc],
    queryFn: async () => (await api.get<Page<Doctor>>('/doctors', { params: { q: dq, specialtyId, city: dc, size: 30 } })).data,
    enabled: step === 1,
  })

  const book = useMutation({
    mutationFn: async () =>
      (await api.post<Appointment>('/appointments', { slotId: slot!.id }, { headers: { 'Idempotency-Key': idemKey.current } })).data,
    onSuccess: (a) => {
      toast(`Rendez-vous confirmé le ${fmtDateTime(a.startTime)}.`)
      qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['slots'] })
      nav('/patient/appointments')
    },
    onError: (e) => {
      toast(errorMessage(e), 'error')
      // The server is the source of truth: refresh availability and let the patient pick again.
      idemKey.current = crypto.randomUUID()
      qc.invalidateQueries({ queryKey: ['slots'] })
      setSlot(null); setStep(3)
    },
  })

  return (
    <>
      <PageHeader title="Prendre un rendez-vous" />
      <Stepper step={step} />

      {step === 1 && (
        <section className="space-y-6">
          <div className="card grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <input className="input pl-10" placeholder="Nom du médecin ou spécialité" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Nom ou spécialité" />
            </div>
            <select className="input" value={specialtyId} onChange={(e) => setSpecialtyId(Number(e.target.value))} aria-label="Spécialité">
              <option value={0}>Toutes les spécialités</option>
              {specialties.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input className="input" placeholder="Ville" value={city} onChange={(e) => setCity(e.target.value)} aria-label="Ville" />
          </div>

          {doctors.isLoading ? <Spinner /> : !doctors.data?.content.length ? (
            <Empty title="Aucun médecin trouvé" hint="Modifiez votre recherche ou retirez un filtre." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {doctors.data.content.map((d) => (
                <button key={d.id} onClick={() => { setDoctor(d); setSlot(null); setStep(2) }}
                  className="card flex items-start gap-4 p-5 text-left transition-colors hover:border-brand">
                  <Initials name={d.name} />
                  <div className="min-w-0">
                    <p className="font-semibold">{d.name}</p>
                    <p className="text-brand">{d.specialtyName ?? 'Spécialité à préciser'}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><MapPin className="h-4 w-4" />{[d.address, d.city].filter(Boolean).join(', ') || 'Adresse non renseignée'}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {step === 2 && doctor && (
        <section className="max-w-2xl space-y-5">
          <button className="btn-ghost" onClick={() => setStep(1)}><ArrowLeft className="h-4 w-4" />Retour</button>
          <div className="card space-y-4 p-6">
            <div className="flex items-center gap-4">
              <Initials name={doctor.name} />
              <div><h2>{doctor.name}</h2><p className="text-brand">{doctor.specialtyName ?? 'Spécialité à préciser'}</p></div>
            </div>
            {doctor.bio && <p>{doctor.bio}</p>}
            <ul className="space-y-2 text-muted">
              <li className="flex items-center gap-2"><MapPin className="h-5 w-5" />{[doctor.address, doctor.city].filter(Boolean).join(', ') || 'Adresse non renseignée'}</li>
              {doctor.phone && <li className="flex items-center gap-2"><Phone className="h-5 w-5" />{doctor.phone}</li>}
              {doctor.feeTnd != null && <li className="flex items-center gap-2"><Banknote className="h-5 w-5" />Consultation : {doctor.feeTnd} TND</li>}
            </ul>
          </div>
          <button className="btn-primary" onClick={() => setStep(3)}>Choisir un créneau</button>
        </section>
      )}

      {step === 3 && doctor && (
        <section className="space-y-5">
          <button className="btn-ghost" onClick={() => setStep(2)}><ArrowLeft className="h-4 w-4" />Retour</button>
          <div className="card space-y-4 p-6">
            <h2>Créneaux de {doctor.name}</h2>
            <SlotPicker doctorId={doctor.id} selected={slot} onSelect={setSlot} />
          </div>
          <button className="btn-primary" disabled={!slot} onClick={() => setStep(4)}>Continuer</button>
        </section>
      )}

      {step === 4 && doctor && slot && (
        <section className="max-w-2xl space-y-5">
          <button className="btn-ghost" onClick={() => setStep(3)}><ArrowLeft className="h-4 w-4" />Modifier le créneau</button>
          <div className="card divide-y divide-line">
            <div className="p-6"><p className="text-sm text-muted">Médecin</p><p className="font-semibold">{doctor.name} · {doctor.specialtyName}</p></div>
            <div className="p-6"><p className="text-sm text-muted">Date et heure</p><p className="font-semibold capitalize">{fmtDateTime(slot.startTime)} – {fmtTime(slot.endTime)}</p></div>
            <div className="p-6"><p className="text-sm text-muted">Lieu</p><p className="font-semibold">{[doctor.address, doctor.city].filter(Boolean).join(', ') || 'Non renseigné'}</p></div>
            {doctor.feeTnd != null && <div className="p-6"><p className="text-sm text-muted">Tarif</p><p className="font-semibold">{doctor.feeTnd} TND</p></div>}
          </div>
          <p className="text-sm text-muted">La disponibilité est revérifiée par le serveur au moment de la confirmation.</p>
          <button className="btn-primary" disabled={book.isPending} onClick={() => book.mutate()}>{book.isPending ? 'Confirmation…' : 'Confirmer le rendez-vous'}</button>
        </section>
      )}
    </>
  )
}
