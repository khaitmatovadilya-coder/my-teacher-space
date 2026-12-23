import { collection, doc, addDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'

export const createGame = (schoolId, data) =>
  addDoc(collection(db, 'games'), { favorite: false, ...data, schoolId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
export function updateGame(id, data) {
  const { id: _i, schoolId: _s, createdAt: _c, ...rest } = data
  return updateDoc(doc(db, 'games', id), { ...rest, updatedAt: serverTimestamp() })
}
export const deleteGame = (id) => deleteDoc(doc(db, 'games', id))
export function duplicateGame(schoolId, game) {
  const { id: _i, schoolId: _s, createdAt: _c, updatedAt: _u, ...rest } = game
  return createGame(schoolId, { ...rest, name: `${game.name} (copy)`, favorite: false })
}
export const setFavorite = (id, favorite) => updateDoc(doc(db, 'games', id), { favorite, updatedAt: serverTimestamp() })
