import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireRole } from './shared/auth'
import { DashboardLayout, PublicLayout } from './shared/layouts'
import Home from './features/home/Home'
import LoginPage from './features/auth/LoginPage'
import RegisterPage from './features/auth/RegisterPage'
import PatientDashboard from './features/appointments/PatientDashboard'
import MyAppointments from './features/appointments/MyAppointments'
import BookingPage from './features/booking/BookingPage'
import NotificationsPage from './features/notifications/NotificationsPage'
import ProfilePage from './features/profile/ProfilePage'
import DoctorCalendar from './features/doctor/DoctorCalendar'
import Availability from './features/doctor/Availability'
import DoctorPatients from './features/doctor/DoctorPatients'
import DoctorProfile from './features/doctor/DoctorProfile'
import AdminStats from './features/admin/AdminStats'
import AdminDoctors from './features/admin/AdminDoctors'
import AdminPatients from './features/admin/AdminPatients'
import AdminSpecialties from './features/admin/AdminSpecialties'
import AdminAppointments from './features/admin/AdminAppointments'

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route path="/patient" element={<RequireRole role="PATIENT"><DashboardLayout /></RequireRole>}>
        <Route index element={<PatientDashboard />} />
        <Route path="book" element={<BookingPage />} />
        <Route path="appointments" element={<MyAppointments mode="upcoming" viewer="PATIENT" />} />
        <Route path="history" element={<MyAppointments mode="history" viewer="PATIENT" />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="/doctor" element={<RequireRole role="DOCTOR"><DashboardLayout /></RequireRole>}>
        <Route index element={<DoctorCalendar />} />
        <Route path="availability" element={<Availability />} />
        <Route path="appointments" element={<MyAppointments mode="upcoming" viewer="DOCTOR" />} />
        <Route path="history" element={<MyAppointments mode="history" viewer="DOCTOR" />} />
        <Route path="patients" element={<DoctorPatients />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<DoctorProfile />} />
      </Route>

      <Route path="/admin" element={<RequireRole role="ADMIN"><DashboardLayout /></RequireRole>}>
        <Route index element={<AdminStats />} />
        <Route path="doctors" element={<AdminDoctors />} />
        <Route path="patients" element={<AdminPatients />} />
        <Route path="specialties" element={<AdminSpecialties />} />
        <Route path="appointments" element={<AdminAppointments />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
