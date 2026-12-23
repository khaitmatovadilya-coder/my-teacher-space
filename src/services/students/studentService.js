import { collection, doc, addDoc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { todayISO } from '../../utils/format.js'
import { db } from '../firebase/config.js'

export const createStudent = (schoolId, data) =>
  addDoc(collection(db, 'students'), { ...data, schoolId, status: 'active', createdAt: serverTimestamp(), updatedAt: serverTimestamp() })

// служебные поля (id, schoolId, createdAt) при редактировании не перезаписываем
export function updateStudent(id, data) {
  const { id: _i, schoolId: _s, createdAt: _c, ...rest } = data
  return updateDoc(doc(db, 'students', id), { ...rest, updatedAt: serverTimestamp() })
}
export const setStudentGroup = (id, groupId) => updateStudent(id, { groupId })
export const setStudentStatus = (id, status) => updateStudent(id, { status })

// Массовое добавление (импорт): записывает учеников пачками по 400
export async function createStudentsBulk(schoolId, rows) {
  for (let i = 0; i < rows.length; i += 400) {
    const batch = writeBatch(db)
    rows.slice(i, i + 400).forEach((r) => batch.set(doc(collection(db, 'students')), {
      schoolId, firstName: r.firstName, lastName: r.lastName, dateOfBirth: r.dateOfBirth || '', groupId: r.groupId || '', level: r.level,
      enrollmentDate: todayISO(), parentName: r.parentName || '', parentContact: r.parentContact || '', notes: r.notes || '',
      status: 'active', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }))
    await batch.commit()
  }
  return rows.length
}
