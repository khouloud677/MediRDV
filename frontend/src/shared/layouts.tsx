import { useState, ReactNode, FormEvent } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { CalendarDays, CalendarPlus, History, LayoutDashboard, LogOut, Menu, Search, Stethoscope, UserRound, Users, X,
         Bell, CalendarClock, ClipboardList, BarChart3, Tags, ShieldCheck } from 'lucide-react'
import { homeFor, useAuth } from './auth'
import NotificationBell from '../features/notifications/NotificationBell'
import { useNotificationStream } from '../features/notifications/useNotifications'
import type { Role } from './types'

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className={`flex items-center gap-2 text-lg font-semibold ${light ? 'text-white' : 'text-brand'}`}>
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${light ? 'bg-white/15' : 'bg-brand'}`}>
        <Stethoscope className="h-5 w-5 text-white" />
      </span>
      MediRDV
    </Link>
  )
}

/** Public website: top navigation bar. */
export function PublicLayout() {
  const { user } = useAuth()
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            {user ? (
              <Link to={homeFor(user.role)} className="btn-primary">Mon espace</Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">Se connecter</Link>
                <Link to="/register" className="btn-primary hidden sm:inline-flex">Créer un compte</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-line bg-white py-6 text-center text-sm text-muted">
        MediRDV – projet microservices · Spring Boot, Eureka, Gateway, JWT, RabbitMQ, Kafka, WebFlux
      </footer>
    </div>
  )
}

interface NavItem { to: string; label: string; icon: ReactNode; end?: boolean }
const ic = 'h-5 w-5'
const NAV: Record<Role, NavItem[]> = {
  PATIENT: [
    { to: '/patient', label: 'Tableau de bord', icon: <LayoutDashboard className={ic} />, end: true },
    { to: '/patient/book', label: 'Prendre rendez-vous', icon: <CalendarPlus className={ic} /> },
    { to: '/patient/appointments', label: 'Mes rendez-vous', icon: <CalendarDays className={ic} /> },
    { to: '/patient/history', label: 'Historique', icon: <History className={ic} /> },
    { to: '/patient/notifications', label: 'Notifications', icon: <Bell className={ic} /> },
    { to: '/patient/profile', label: 'Mon profil', icon: <UserRound className={ic} /> },
  ],
  DOCTOR: [
    { to: '/doctor', label: 'Calendrier', icon: <CalendarDays className={ic} />, end: true },
    { to: '/doctor/availability', label: 'Disponibilités', icon: <CalendarClock className={ic} /> },
    { to: '/doctor/appointments', label: 'Rendez-vous à venir', icon: <ClipboardList className={ic} /> },
    { to: '/doctor/history', label: 'Historique', icon: <History className={ic} /> },
    { to: '/doctor/patients', label: 'Patients', icon: <Users className={ic} /> },
    { to: '/doctor/notifications', label: 'Notifications', icon: <Bell className={ic} /> },
    { to: '/doctor/profile', label: 'Mon profil', icon: <UserRound className={ic} /> },
  ],
  ADMIN: [
    { to: '/admin', label: 'Statistiques', icon: <BarChart3 className={ic} />, end: true },
    { to: '/admin/doctors', label: 'Médecins', icon: <Stethoscope className={ic} /> },
    { to: '/admin/patients', label: 'Patients', icon: <Users className={ic} /> },
    { to: '/admin/specialties', label: 'Spécialités', icon: <Tags className={ic} /> },
    { to: '/admin/appointments', label: 'Rendez-vous', icon: <ShieldCheck className={ic} /> },
  ],
}

function SidebarNav({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1 p-3" aria-label="Navigation principale">
      {NAV[role].map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} onClick={onNavigate}
          className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium transition-colors ${
            isActive ? 'bg-white text-brand shadow-card' : 'text-white/85 hover:bg-white/10'}`}>
          {i.icon}{i.label}
        </NavLink>
      ))}
    </nav>
  )
}

/** Authenticated area: sidebar + topbar (search, notifications, profile) + page content. */
export function DashboardLayout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [drawer, setDrawer] = useState(false)
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')
  useNotificationStream()
  if (!user) return null
  const base = homeFor(user.role)

  const search = (e: FormEvent) => { e.preventDefault(); nav(`/patient/book?q=${encodeURIComponent(q)}`) }
  const roleLabel = { PATIENT: 'Patient', DOCTOR: 'Médecin', ADMIN: 'Administrateur' }[user.role]

  return (
    <div className="min-h-screen lg:flex">
      {/* desktop sidebar */}
      <aside className="hidden w-64 shrink-0 bg-brand lg:block">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="p-5"><Logo light /></div>
          <div className="flex-1 overflow-y-auto"><SidebarNav role={user.role} /></div>
          <div className="p-4 text-sm text-white/70">{roleLabel}</div>
        </div>
      </aside>

      {/* mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setDrawer(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-brand">
            <div className="flex items-center justify-between p-5">
              <Logo light />
              <button onClick={() => setDrawer(false)} aria-label="Fermer le menu" className="text-white"><X className="h-6 w-6" /></button>
            </div>
            <SidebarNav role={user.role} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:px-8">
          <button className="rounded-lg border border-line bg-white p-2.5 lg:hidden" onClick={() => setDrawer(true)} aria-label="Ouvrir le menu">
            <Menu className="h-5 w-5" />
          </button>
          {user.role === 'PATIENT' ? (
            <form onSubmit={search} className="relative hidden max-w-md flex-1 sm:block" role="search">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <input className="input pl-10" placeholder="Rechercher un médecin, une spécialité…" value={q}
                     onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un médecin" />
            </form>
          ) : <div className="flex-1" />}
          <div className="flex-1 sm:hidden" />
          <NotificationBell basePath={base} />
          <div className="relative">
            <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-lg border border-line bg-white py-1.5 pl-1.5 pr-3 hover:bg-paper" aria-label="Menu du profil">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">{user.firstName[0]}{user.lastName[0]}</span>
              <span className="hidden text-base font-medium sm:inline">{user.firstName}</span>
            </button>
            {menu && (
              <div className="card absolute right-0 z-40 mt-2 w-52 p-1.5 shadow-pop" onMouseLeave={() => setMenu(false)}>
                <p className="px-3 py-2 text-sm text-muted">{user.email}</p>
                {user.role !== 'ADMIN' && (
                  <Link to={`${base}/profile`} onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-paper"><UserRound className="h-4 w-4" />Mon profil</Link>
                )}
                <button onClick={() => { logout(); nav('/') }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-paper"><LogOut className="h-4 w-4" />Se déconnecter</button>
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8"><Outlet /></main>
      </div>
    </div>
  )
}
