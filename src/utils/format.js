export const LEVELS = ['Starter', 'A1', 'A2', 'B1', 'B2', 'C1']
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const GROUP_STATUS = { active: 'Active', paused: 'Paused', finished: 'Finished' }
export const fullName = (s) => `${s.firstName || ''} ${s.lastName || ''}`.trim()
export const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
// serverTimestamp ещё не вернулся с сервера -> считаем "сейчас"
export const tsToDate = (t) => (t?.toDate ? t.toDate() : new Date())
export function timeAgo(date) {
  const days = Math.floor((Date.now() - date.getTime()) / 86400000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return `${days} days ago`
}
export const HW_STATUS = {
  completed: { label: 'Completed', tone: 'sage' },
  partial: { label: 'Partially completed', tone: 'lav' },
  not_completed: { label: 'Not completed', tone: 'blush' },
  not_checked: { label: 'Not checked', tone: 'cream' },
}
// Кому назначено задание: одному ученику или всем активным ученикам группы
export const assigneesOf = (hw, students) =>
  hw.studentId ? students.filter((s) => s.id === hw.studentId) : students.filter((s) => s.status === 'active' && s.groupId === hw.groupId)
export const statusKey = (hwId, studentId) => `${hwId}_${studentId}`
