import { collection, doc, addDoc, updateDoc, getDocs, query, where, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'

export const createGroup = (schoolId, data) =>
  addDoc(collection(db, 'groups'), { ...data, schoolId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })

export function updateGroup(id, data) {
  const { id: _i, schoolId: _s, createdAt: _c, ...rest } = data
  return updateDoc(doc(db, 'groups', id), { ...rest, updatedAt: serverTimestamp() })
}

// Удаляет группу; ученики остаются в школе, но без группы.
export async function deleteGroup(schoolId, id) {
  const snap = await getDocs(query(collection(db, 'students'), where('schoolId', '==', schoolId), where('groupId', '==', id)))
  const batch = writeBatch(db)
  snap.docs.forEach((d) => batch.update(d.ref, { groupId: '', updatedAt: serverTimestamp() }))
  batch.delete(doc(db, 'groups', id))
  await batch.commit()
}
