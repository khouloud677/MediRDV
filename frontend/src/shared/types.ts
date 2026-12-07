export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN'

export interface User {
  id: number; email: string; role: Role; firstName: string; lastName: string
  phone?: string | null; birthDate?: string | null; enabled: boolean; createdAt: string
}
export interface AuthResponse { token: string; user: User }

export interface Specialty { id: number; name: string }

export interface Doctor {
  id: number; userId: number; name: string; specialtyId: number | null; specialtyName: string | null
  address?: string | null; city?: string | null; phone?: string | null; bio?: string | null; feeTnd?: number | null
}

export type SlotStatus = 'AVAILABLE' | 'RESERVED' | 'BOOKED'
export interface Slot { id: number; doctorId: number; startTime: string; endTime: string; status: SlotStatus }

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'FAILED'
export interface Appointment {
  id: number; patientId: number; patientName: string; patientEmail: string
  doctorId: number; doctorUserId: number; doctorName: string; specialty: string | null
  address: string | null; city: string | null; slotId: number
  startTime: string; endTime: string; status: AppointmentStatus; createdAt: string
}

export interface AppNotification {
  id: number; recipientId: number; type: string; message: string
  appointmentId: number | null; read: boolean; createdAt: string
}

export interface Page<T> { content: T[]; totalElements: number; number?: number; page?: number; size: number }
export interface Point { label: string; value: number }
export interface Stats {
  created: number; cancelled: number; rescheduled: number
  createdPerDay: Point[]; bySpecialty: Point[]; topDoctors: Point[]
}
