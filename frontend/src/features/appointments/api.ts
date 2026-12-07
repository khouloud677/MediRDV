import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api'
import type { Appointment } from '../../shared/types'

export const useMyAppointments = () =>
  useQuery({ queryKey: ['appointments', 'mine'], queryFn: async () => (await api.get<Appointment[]>('/appointments/mine')).data })

const now = () => Date.now()
export const isUpcoming = (a: Appointment) => a.status === 'CONFIRMED' && new Date(a.endTime).getTime() > now()
export const upcoming = (l: Appointment[]) => l.filter(isUpcoming).sort((a, b) => a.startTime.localeCompare(b.startTime))
export const history = (l: Appointment[]) => l.filter((a) => !isUpcoming(a)).sort((a, b) => b.startTime.localeCompare(a.startTime))

/** Same rule as the server (24h notice). The server remains the authority: it re-checks and answers 409. */
export const hoursUntil = (a: Appointment) => (new Date(a.startTime).getTime() - now()) / 3_600_000
