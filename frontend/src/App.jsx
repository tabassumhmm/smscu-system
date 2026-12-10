import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import HomeRedirect from './auth/HomeRedirect'
import StudentLayout from './layouts/StudentLayout'
import TeacherLayout from './layouts/TeacherLayout'
import AdminLayout from './layouts/AdminLayout'
import SystemLayout from './layouts/SystemLayout'
import PortalShell from './PortalShell'
import SiteApp from './site/SiteApp'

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
import PayOnlinePage from './pages/PayOnlinePage'
import PaymentResultPage from './pages/PaymentResultPage'
import ChangePasswordPage from './pages/ChangePasswordPage'

// Teacher Portal pages
import TeacherDashboardPage from './pages/teacher/TeacherDashboardPage'
import TeacherProfilePage from './pages/teacher/TeacherProfilePage'
import TeacherClassesPage from './pages/teacher/TeacherClassesPage'
import TeacherStudentsPage from './pages/teacher/TeacherStudentsPage'
import TeacherStudentDetailPage from './pages/teacher/TeacherStudentDetailPage'
import TeacherAttendancePage from './pages/teacher/TeacherAttendancePage'
import TeacherRoutinePage from './pages/teacher/TeacherRoutinePage'

// Admin Portal pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminStudentsPage from './pages/admin/AdminStudentsPage'
import AdminStudentFormPage from './pages/admin/AdminStudentFormPage'
import AdminStudentDetailPage from './pages/admin/AdminStudentDetailPage'
import AdminTeachersPage from './pages/admin/AdminTeachersPage'
import AdminTeacherFormPage from './pages/admin/AdminTeacherFormPage'
import AdminTeacherDetailPage from './pages/admin/AdminTeacherDetailPage'
import AdminAssignmentsPage from './pages/admin/AdminAssignmentsPage'
import AdminClassesPage from './pages/admin/AdminClassesPage'
import AdminSectionsPage from './pages/admin/AdminSectionsPage'
import AdminEnrollmentsPage from './pages/admin/AdminEnrollmentsPage'
import AdminNoticesPage from './pages/admin/AdminNoticesPage'
import AdminNoticeFormPage from './pages/admin/AdminNoticeFormPage'
import AdminAdmissionsPage from './pages/admin/AdminAdmissionsPage'
import AdminAdmissionDetailPage from './pages/admin/AdminAdmissionDetailPage'

// System Admin Portal pages (super_admin only)
import SystemDashboardPage from './pages/system/SystemDashboardPage'
import SystemUsersPage from './pages/system/SystemUsersPage'
import SystemSchoolInfoPage from './pages/system/SystemSchoolInfoPage'
import SystemSessionsPage from './pages/system/SystemSessionsPage'
import SystemActivityLogsPage from './pages/system/SystemActivityLogsPage'

const ADMIN_ROLES = ['school_admin', 'super_admin']

// One application, one login, one token:
//  - portal addresses (/dashboard, /teacher/..., /admin/...) show the portals, protected by role
//  - every other address (/, /history, /notice, /contact, /login ...) shows the public website
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* ---------- Portals: portal styles, protected by role ---------- */}
          <Route element={<PortalShell />}>
            {/* "My Portal" link: a signed-in user goes to their own dashboard, others to /login */}
            <Route path="/portal" element={<HomeRedirect />} />

            {/* Student Portal: needs a logged-in STUDENT */}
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
                <Route path="/fees/:id/pay-online" element={<PayOnlinePage />} />
                <Route path="/fees/payment-result" element={<PaymentResultPage />} />
                <Route path="/change-password" element={<ChangePasswordPage />} />
              </Route>
            </Route>

            {/* Teacher Portal: needs a logged-in TEACHER */}
            <Route element={<ProtectedRoute role="teacher" />}>
              <Route element={<TeacherLayout />}>
                <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
                <Route path="/teacher/profile" element={<TeacherProfilePage />} />
                <Route path="/teacher/classes" element={<TeacherClassesPage />} />
                <Route path="/teacher/students" element={<TeacherStudentsPage />} />
                <Route path="/teacher/students/:code" element={<TeacherStudentDetailPage />} />
                <Route path="/teacher/attendance" element={<TeacherAttendancePage />} />
                <Route path="/teacher/routine" element={<TeacherRoutinePage />} />
                <Route path="/teacher/notices" element={<NoticesPage base="/teacher" />} />
                <Route path="/teacher/change-password" element={<ChangePasswordPage endpoint="/teacher/password" />} />
              </Route>
            </Route>

            {/* Admin Portal: needs a logged-in ADMIN (school admin or super admin) */}
            <Route element={<ProtectedRoute role={ADMIN_ROLES} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/students" element={<AdminStudentsPage />} />
                <Route path="/admin/students/new" element={<AdminStudentFormPage />} />
                <Route path="/admin/students/:code" element={<AdminStudentDetailPage />} />
                <Route path="/admin/students/:code/edit" element={<AdminStudentFormPage />} />
                <Route path="/admin/teachers" element={<AdminTeachersPage />} />
                <Route path="/admin/teachers/new" element={<AdminTeacherFormPage />} />
                <Route path="/admin/teachers/:code" element={<AdminTeacherDetailPage />} />
                <Route path="/admin/teachers/:code/edit" element={<AdminTeacherFormPage />} />
                <Route path="/admin/assignments" element={<AdminAssignmentsPage />} />
                <Route path="/admin/classes" element={<AdminClassesPage />} />
                <Route path="/admin/sections" element={<AdminSectionsPage />} />
                <Route path="/admin/enrollments" element={<AdminEnrollmentsPage />} />
                <Route path="/admin/notices" element={<AdminNoticesPage />} />
                <Route path="/admin/notices/new" element={<AdminNoticeFormPage />} />
                <Route path="/admin/notices/:id/edit" element={<AdminNoticeFormPage />} />
                <Route path="/admin/admissions" element={<AdminAdmissionsPage />} />
                <Route path="/admin/admissions/:id" element={<AdminAdmissionDetailPage />} />
                <Route path="/admin/change-password" element={<ChangePasswordPage endpoint="/admin/password" />} />
              </Route>
            </Route>

            {/* System Admin Portal: needs a logged-in SUPER ADMIN */}
            <Route element={<ProtectedRoute role="super_admin" />}>
              <Route element={<SystemLayout />}>
                <Route path="/system/dashboard" element={<SystemDashboardPage />} />
                <Route path="/system/users" element={<SystemUsersPage />} />
                <Route path="/system/school" element={<SystemSchoolInfoPage />} />
                <Route path="/system/sessions" element={<SystemSessionsPage />} />
                <Route path="/system/activity-logs" element={<SystemActivityLogsPage />} />
                <Route path="/system/change-password" element={<ChangePasswordPage endpoint="/admin/password" />} />
              </Route>
            </Route>
          </Route>

          {/* ---------- Public website: Home, About, Academic, Admission, Gallery, Contact, Login ---------- */}
          {/* Every address that is not a portal address belongs to the website */}
          <Route path="*" element={<SiteApp />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}