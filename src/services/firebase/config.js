// Подключение Firebase. Значения читаются из переменных окружения сборки Vite:
// локально — из .env.local (см. .env.example), на GitHub Actions — из Repository Secrets.
// ВАЖНО: Vite подставляет import.meta.env.* статически при сборке. Если секрет в GitHub
// отсутствует или пуст, в бандл попадает ПУСТАЯ строка — это не ошибка сборки, а тихая
// потеря конфигурации. Поэтому здесь ведётся точный учёт недостающих переменных,
// чтобы диагностика была явной, а не скрытой за try/catch.
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const env = import.meta.env
const clean = (v) => (typeof v === 'string' ? v.trim() : '')
const firebaseConfig = {
  apiKey: clean(env.VITE_FIREBASE_API_KEY),
  authDomain: clean(env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: clean(env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: clean(env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: clean(env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: clean(env.VITE_FIREBASE_APP_ID),
}

// Какие именно переменные не дошли до сборки (без значений!).
export const missingEnvVars = Object.entries({
  VITE_FIREBASE_API_KEY: firebaseConfig.apiKey,
  VITE_FIREBASE_AUTH_DOMAIN: firebaseConfig.authDomain,
  VITE_FIREBASE_PROJECT_ID: firebaseConfig.projectId,
  VITE_FIREBASE_STORAGE_BUCKET: firebaseConfig.storageBucket,
  VITE_FIREBASE_MESSAGING_SENDER_ID: firebaseConfig.messagingSenderId,
  VITE_FIREBASE_APP_ID: firebaseConfig.appId,
})
  .filter(([, v]) => !v)
  .map(([k]) => k)

// Минимально необходимое для Auth + Firestore: apiKey, authDomain, projectId, appId.
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId,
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
    // Storage опционален: без VITE_FIREBASE_STORAGE_BUCKET остальное продолжает работать.
    if (firebaseConfig.storageBucket) storage = getStorage(app)
    console.info('[MTS] Firebase initialised', {
      projectId: firebaseConfig.projectId,
      authDomain: firebaseConfig.authDomain,
      storage: storage ? 'on' : 'off',
      missingEnvVars: missingEnvVars.length ? missingEnvVars : 'none',
    })
  } catch (err) {
    // Не глушим ошибку: показываем её в консоли и в интерфейсе (srcError).
    console.error('[MTS] Firebase init FAILED:', err?.code || '', err?.message || err)
    app = null; auth = null; db = null; storage = null
  }
} else if (missingEnvVars.length) {
  console.error(
    '[MTS] Firebase NOT configured. Missing/empty build-time variables (GitHub Secrets):',
    missingEnvVars.join(', '),
  )
}

// Человекочитаемая причина, почему Firebase недоступен (для экрана входа / ошибок).
export const configError = isFirebaseConfigured
  ? (auth && db ? '' : 'Firebase failed to initialise — see browser console ([MTS] Firebase init FAILED).')
  : `Firebase configuration is missing in this build. Empty GitHub Secrets / env vars: ${
      missingEnvVars.length ? missingEnvVars.join(', ') : 'VITE_FIREBASE_* (set all six in repo Settings → Secrets and variables → Actions)'
    }. Values are injected at BUILD time by GitHub Actions — after adding them, re-run the "Deploy to GitHub Pages" workflow.`
