import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import StudentLayout from './layouts/StudentLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ProfilePage from './pages/ProfilePage'
import PrintProfilePage from './pages/PrintProfilePage'
import AttendancePage from './pages/AttendancePage'
import ResultsPage from './pages/ResultsPage'
import PrintResultPage from './pages/PrintResultPage'
import RoutinePage from './pages/RoutinePage'
import NoticesPage from './pages/NoticesPage'
import FeesPage from './pages/FeesPage'
import ChangePasswordPage from './pages/ChangePasswordPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Everything inside here needs a logged-in STUDENT */}
          <Route element={<ProtectedRoute role="student" />}>
            {/* Print sheets have no sidebar, so they sit outside the layout */}
            <Route path="/profile/print" element={<PrintProfilePage />} />
            <Route path="/results/print/:examId" element={<PrintResultPage />} />

            <Route element={<StudentLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/routine" element={<RoutinePage />} />
              <Route path="/notices" element={<NoticesPage />} />
              <Route path="/fees" element={<FeesPage />} />
              <Route path="/change-password" element={<ChangePasswordPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}