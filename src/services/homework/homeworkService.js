import { collection, doc, addDoc, updateDoc, setDoc, getDocs, query, where, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { statusKey } from '../../utils/format.js'

export const createHomework = (schoolId, data) =>
  addDoc(collection(db, 'homework'), { ...data, schoolId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })

export function updateHomework(id, data) {
  const { id: _i, schoolId: _s, createdAt: _c, ...rest } = data
  return updateDoc(doc(db, 'homework', id), { ...rest, updatedAt: serverTimestamp() })
}

// Удаляет задание вместе со всеми отметками о выполнении
export async function deleteHomework(schoolId, id) {
  const snap = await getDocs(query(collection(db, 'homeworkStatus'), where('schoolId', '==', schoolId), where('homeworkId', '==', id)))
  const batch = writeBatch(db)
  snap.docs.forEach((d) => batch.delete(d.ref))
  batch.delete(doc(db, 'homework', id))
  await batch.commit()
}

// Одна отметка = один документ с понятным id: задание_ученик
export function saveStatus({ schoolId, hw, studentId, status, exists }) {
  const ref = doc(db, 'homeworkStatus', statusKey(hw.id, studentId))
  if (exists) return updateDoc(ref, { status, updatedAt: serverTimestamp() })
  return setDoc(ref, { schoolId, homeworkId: hw.id, studentId, groupId: hw.groupId, status, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
}
