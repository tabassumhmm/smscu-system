import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import HomeRedirect from './auth/HomeRedirect'
import StudentLayout from './layouts/StudentLayout'
import TeacherLayout from './layouts/TeacherLayout'
import LoginPage from './pages/LoginPage'
import PlaceholderPage from './pages/PlaceholderPage'

// Student Portal pages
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

// Teacher Portal pages
import TeacherDashboardPage from './pages/teacher/TeacherDashboardPage'
import TeacherClassesPage from './pages/teacher/TeacherClassesPage'
import TeacherStudentsPage from './pages/teacher/TeacherStudentsPage'
import TeacherStudentDetailPage from './pages/teacher/TeacherStudentDetailPage'
import TeacherAttendancePage from './pages/teacher/TeacherAttendancePage'
import TeacherRoutinePage from './pages/teacher/TeacherRoutinePage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* ---------- Student Portal: needs a logged-in STUDENT ---------- */}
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

          {/* ---------- Teacher Portal: needs a logged-in TEACHER ---------- */}
          <Route element={<ProtectedRoute role="teacher" />}>
            <Route element={<TeacherLayout />}>
              <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
              <Route path="/teacher/profile" element={<PlaceholderPage title="My Profile" step="Step T6" />} />
              <Route path="/teacher/classes" element={<TeacherClassesPage />} />
              <Route path="/teacher/students" element={<TeacherStudentsPage />} />
              <Route path="/teacher/students/:code" element={<TeacherStudentDetailPage />} />
              <Route path="/teacher/attendance" element={<TeacherAttendancePage />} />
              <Route path="/teacher/routine" element={<TeacherRoutinePage />} />
              <Route path="/teacher/notices" element={<PlaceholderPage title="Notices" step="Step T6" />} />
              <Route path="/teacher/change-password" element={<PlaceholderPage title="Change Password" step="Step T6" />} />
            </Route>
          </Route>

          {/* Everything else: send each person to their own home */}
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}