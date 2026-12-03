import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import StudentLayout from './layouts/StudentLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import PlaceholderPage from './pages/PlaceholderPage'
import AttendancePage from './pages/AttendancePage'
import ResultsPage from './pages/ResultsPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Everything inside here needs a logged-in STUDENT, and shows inside the layout */}
          <Route element={<ProtectedRoute role="student" />}>
            <Route element={<StudentLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<PlaceholderPage title="My Profile" step="Step 15" />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/results" element={<PlaceholderPage title="Results" step="Step 17" />} />
              <Route path="/routine" element={<PlaceholderPage title="Class Routine" step="Step 18" />} />
              <Route path="/notices" element={<PlaceholderPage title="Notices" step="Step 19" />} />
              <Route path="/fees" element={<PlaceholderPage title="Fee Status" step="Step 20" />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}