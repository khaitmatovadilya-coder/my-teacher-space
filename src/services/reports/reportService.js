import { collection, doc, addDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'

export const createReport = (schoolId, data) =>
  addDoc(collection(db, 'reports'), { ...data, schoolId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
export function updateReport(id, data) {
  const { id: _i, schoolId: _s, createdAt: _c, ...rest } = data
  return updateDoc(doc(db, 'reports', id), { ...rest, updatedAt: serverTimestamp() })
}
export const deleteReport = (id) => deleteDoc(doc(db, 'reports', id))
// Критерии оценки (зелёный/жёлтый/красный) хранятся в документе школы
export const saveCriteria = (schoolId, reportCriteria) =>
  updateDoc(doc(db, 'schools', schoolId), { reportCriteria, updatedAt: serverTimestamp() })
