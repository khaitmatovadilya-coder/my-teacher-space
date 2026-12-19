import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './layouts/AppLayout.jsx'
import Dashboard from './pages/Dashboard/Dashboard.jsx'
import Placeholder from './pages/Placeholder/Placeholder.jsx'
import AuthPage from './pages/Auth/AuthPage.jsx'
import StudentsPage from './pages/Students/StudentsPage.jsx'
import StudentProfile from './pages/Students/StudentProfile.jsx'
import Settings from './pages/Settings/Settings.jsx'
import StudentHome from './pages/Student/StudentHome.jsx'
import { RequireAuth } from './components/Guards.jsx'
import { useAuth } from './contexts/AuthContext.jsx'

const SECTIONS = [
  { path: 'homework', title: 'Homework', phase: 'Phase 4', description: 'Assign homework and track completion.' },
  { path: 'tests', title: 'Tests & Results', phase: 'Phase 5', description: 'Create tests, collect results and see analytics.' },
  { path: 'games', title: 'Games & Activities', phase: 'Phase 6', description: 'Your library of interactive games.' },
  { path: 'reports', title: 'Parent Reports', phase: 'Phase 7', description: 'Generate monthly reports for parents.' },
  { path: 'planner', title: 'Lesson Planner', phase: 'Phase 8', description: 'Plan lessons and keep group history.' },
  { path: 'library', title: 'Resource Library', phase: 'Phase 9', description: 'Store and organise teaching materials.' },
]

// Учитель видит панель управления, ученик, свой кабинет.
function Shell() {
  const { isTeacher, profile } = useAuth()
  if (profile.role === 'student') return <StudentHome />
  if (!isTeacher) return <Navigate to="/login" replace />
  return <AppLayout />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route element={<RequireAuth><Shell /></RequireAuth>}>
        <Route index element={<Dashboard />} />
        {SECTIONS.map((s) => <Route key={s.path} path={s.path} element={<Placeholder {...s} />} />)}
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:id" element={<StudentProfile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Placeholder title="Page not found" phase="—" description="Use the menu to go back." />} />
      </Route>
    </Routes>
  )
}
