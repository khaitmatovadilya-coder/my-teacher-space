// Подключение Firebase. Ключи читаются из .env.local (см. .env.example).
// Пока ключи не заданы, приложение работает в демо-режиме и ничего не ломается.
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const env = import.meta.env
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
)

let app = null
export let auth = null
export let db = null
export let storage = null

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig)
    auth = getAuth(app)
    db = getFirestore(app)
    // Если VITE_FIREBASE_STORAGE_BUCKET не задан или пуст — Firebase SDK падает с неясной ошибкой.
    // В этом случае просто не подключаем Storage: Firestore и Auth продолжают работать.
    if (firebaseConfig.storageBucket) storage = getStorage(app)
  } catch (err) {
    console.error('Firebase init failed:', err?.message || err)
    app = null; auth = null; db = null; storage = null
  }
}
