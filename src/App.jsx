import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './layouts/AppLayout.jsx'
import Placeholder from './pages/Placeholder/Placeholder.jsx'
import AuthPage from './pages/Auth/AuthPage.jsx'
import { RequireAuth } from './components/Guards.jsx'
import { useAuth } from './contexts/AuthContext.jsx'

// Страницы загружаются по мере необходимости: ученик, открывший ссылку на тест, не скачивает весь кабинет учителя.
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard.jsx'))
const StudentsPage = lazy(() => import('./pages/Students/StudentsPage.jsx'))
const StudentProfile = lazy(() => import('./pages/Students/StudentProfile.jsx'))
const Homework = lazy(() => import('./pages/Homework/Homework.jsx'))
const Tests = lazy(() => import('./pages/Tests/Tests.jsx'))
const ImportTest = lazy(() => import('./pages/Tests/ImportTest.jsx'))
const SessionMonitor = lazy(() => import('./pages/Tests/SessionMonitor.jsx'))
const TestBuilder = lazy(() => import('./pages/Tests/TestBuilder.jsx'))
const TestRunner = lazy(() => import('./pages/Tests/TestRunner.jsx'))
const StudentTest = lazy(() => import('./pages/Join/StudentTest.jsx'))
const Games = lazy(() => import('./pages/Games/Games.jsx'))
const Reports = lazy(() => import('./pages/Reports/Reports.jsx'))
const Planner = lazy(() => import('./pages/Planner/Planner.jsx'))
const Library = lazy(() => import('./pages/Library/Library.jsx'))
const Settings = lazy(() => import('./pages/Settings/Settings.jsx'))
const StudentHome = lazy(() => import('./pages/Student/StudentHome.jsx'))

// Учитель видит панель управления, ученик, свой кабинет.
function Shell() {
  const { isTeacher, profile } = useAuth()
  if (profile.role === 'student') return <Suspense fallback={null}><StudentHome /></Suspense>
  if (!isTeacher) return <Navigate to="/login" replace />
  return <AppLayout />
}

export default function App() {
  return (
    <Suspense fallback={<p className="muted" style={{ padding: 24 }}>Loading…</p>}>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/join" element={<StudentTest />} />
        <Route path="/join/:code" element={<StudentTest />} />
        <Route element={<RequireAuth><Shell /></RequireAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="students/:id" element={<StudentProfile />} />
          <Route path="homework" element={<Homework />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/sessions/:code" element={<SessionMonitor />} />
          <Route path="tests/import" element={<ImportTest />} />
          <Route path="tests/new" element={<TestBuilder />} />
          <Route path="tests/:id/edit" element={<TestBuilder />} />
          <Route path="tests/:testId/run" element={<TestRunner />} />
          <Route path="games" element={<Games />} />
          <Route path="reports" element={<Reports />} />
          <Route path="planner" element={<Planner />} />
          <Route path="library" element={<Library />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Placeholder title="Page not found" phase="—" description="Use the menu to go back." />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
