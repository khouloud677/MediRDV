import { ReactNode, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import type { AppointmentStatus } from './types'

export function Spinner({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-8 text-muted" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> <span className="text-sm">{label}</span>
    </div>
  )
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function ErrorBox({ text }: { text: string }) {
  return <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{text}</div>
}

const STATUS: Record<AppointmentStatus, { label: string; cls: string }> = {
  CONFIRMED: { label: 'Confirmé', cls: 'bg-brand-soft text-brand' },
  COMPLETED: { label: 'Terminé', cls: 'bg-sage-soft text-sage-dark' },
  CANCELLED: { label: 'Annulé', cls: 'bg-red-50 text-red-700' },
  PENDING: { label: 'En cours', cls: 'bg-amber-50 text-amber-700' },
  FAILED: { label: 'Échoué', cls: 'bg-red-50 text-red-700' },
}
export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const s = STATUS[status]
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-sm font-medium ${s.cls}`}>{s.label}</span>
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
           className={`card max-h-[90vh] w-full overflow-y-auto rounded-b-none p-6 shadow-pop sm:rounded-b-xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2>{title}</h2>
          <button onClick={onClose} aria-label="Fermer" className="rounded-lg p-1 text-muted hover:bg-paper"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>
}

export function Initials({ name }: { name: string }) {
  const t = name.replace(/^Dr\.?\s+/i, '').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  return <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sage-soft font-semibold text-sage-dark" aria-hidden>{t}</div>
}

export function ConfirmDialog({ title, text, confirmLabel, onConfirm, onClose, busy }:
  { title: string; text: string; confirmLabel: string; onConfirm: () => void; onClose: () => void; busy?: boolean }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-muted">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Retour</button>
        <button className="btn-danger" onClick={onConfirm} disabled={busy}>{confirmLabel}</button>
      </div>
    </Modal>
  )
}
