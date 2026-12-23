// Вход, регистрация и работа с профилем. Пароли хранит только Firebase Authentication.
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail, updateProfile, deleteUser,
} from 'firebase/auth'
import { doc, collection, getDoc, writeBatch, updateDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'

export const login = (email, password) => signInWithEmailAndPassword(auth, email, password)
export const logout = () => signOut(auth)
export const resetPassword = (email) => sendPasswordResetEmail(auth, email)

// Регистрация учителя: создаёт аккаунт, школу и профиль одной атомарной записью.
export async function registerTeacher({ email, password, displayName, schoolName }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password)
  const uid = cred.user.uid
  try {
    await updateProfile(cred.user, { displayName })
    const schoolRef = doc(collection(db, 'schools'))
    const batch = writeBatch(db)
    batch.set(schoolRef, {
      id: schoolRef.id, name: schoolName, ownerId: uid,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    batch.set(doc(db, 'users', uid), {
      uid, email, displayName, role: 'teacher', schoolId: schoolRef.id,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    await batch.commit()
  } catch (err) {
    // Если профиль не записался, удаляем пустой аккаунт, чтобы можно было повторить регистрацию.
    await deleteUser(cred.user).catch(() => {})
    throw err
  }
}

export async function loadProfile(uid) {
  const userSnap = await getDoc(doc(db, 'users', uid))
  if (!userSnap.exists()) return { profile: null, school: null }
  const profile = userSnap.data()
  const schoolSnap = await getDoc(doc(db, 'schools', profile.schoolId))
  return { profile, school: schoolSnap.exists() ? schoolSnap.data() : null }
}

export async function saveTeacherSettings({ uid, schoolId, displayName, schoolName }) {
  if (auth.currentUser) await updateProfile(auth.currentUser, { displayName })
  await updateDoc(doc(db, 'users', uid), { displayName, updatedAt: serverTimestamp() })
  await updateDoc(doc(db, 'schools', schoolId), { name: schoolName, updatedAt: serverTimestamp() })
}

// Понятные сообщения вместо кодов Firebase. Неизвестные ошибки показываем как есть, не скрываем.
export function explainError(err) {
  const map = {
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/invalid-email': 'This email address is not valid.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
    'auth/weak-password': 'Password is too weak. Use at least 8 characters.',
    'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
    'auth/network-request-failed': 'No connection. Check your internet and try again.',
    'auth/operation-not-allowed': 'Email/Password sign-in is turned off. Enable it in Firebase Console → Authentication → Sign-in method.',
    'storage/unauthorized': 'Storage rules blocked this action. Publish firebase/storage.rules in Firebase Console → Storage → Rules.',
    'storage/bucket-not-found': 'Firebase Storage is not set up yet. Open Firebase Console → Storage → Get started.',
    'storage/quota-exceeded': 'The storage quota is used up.',
    'storage/retry-limit-exceeded': 'The upload took too long. Check your connection and try again.',
    'permission-denied': 'Firebase rules blocked this action. Check that firestore.rules is published.',
  }
  const code = err?.code?.replace('firestore/', '')
  return map[err?.code] || map[code] || `${err?.message || 'Something went wrong.'}${err?.code ? ` (${err.code})` : ''}`
}
