import { Link } from 'react-router-dom'
import { CalendarCheck, Search, BellRing } from 'lucide-react'

export default function Home() {
  const steps = [
    { icon: <Search className="h-6 w-6" />, title: 'Trouvez votre médecin', text: 'Recherchez par nom, spécialité ou ville et consultez son profil et son adresse.' },
    { icon: <CalendarCheck className="h-6 w-6" />, title: 'Choisissez un créneau', text: 'Seuls les horaires réellement libres sont proposés. Le serveur revérifie à la confirmation.' },
    { icon: <BellRing className="h-6 w-6" />, title: 'Soyez averti', text: 'Une notification en temps réel confirme, annule ou déplace chaque rendez-vous.' },
  ]
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <h1 className="text-3xl leading-tight sm:text-[2.5rem]">Prenez rendez-vous avec votre médecin, sans attendre au téléphone.</h1>
          <p className="mt-5 max-w-lg text-lg text-muted">Consultez les disponibilités en direct, réservez en quatre étapes et gérez vos rendez-vous depuis un seul espace.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary">Créer mon compte patient</Link>
            <Link to="/login" className="btn-ghost">J’ai déjà un compte</Link>
          </div>
        </div>
        <div className="card p-6">
          <p className="text-sm text-muted">Prochain rendez-vous</p>
          <p className="mt-1 text-xl font-semibold">Dr Sami Ben Salah · Cardiologie</p>
          <p className="mt-1 text-muted">Mardi 10:00 · 12 Avenue Habib Bourguiba, Tunis</p>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Exemple de créneaux">
            {['09:00', '09:30', '10:00', '10:30', '11:00'].map((t, i) => (
              <span key={t} className={`rounded-lg px-3 py-2 text-sm font-medium ${
                i === 2 ? 'bg-slot-sel text-white' : i === 1 ? 'bg-slot-offSoft text-slot-off line-through' : 'bg-slot-availSoft text-[#2F6E46]'}`}>{t}</span>
            ))}
          </div>
        </div>
      </section>
      <section className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.title}>
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-sage-soft text-sage-dark">{s.icon}</div>
              <h3 className="text-lg">{s.title}</h3>
              <p className="mt-1.5 text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
