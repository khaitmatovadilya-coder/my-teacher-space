import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, isFirebaseConfigured, configError } from '../services/firebase/config.js'
import * as svc from '../services/auth/authService.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

// Если Firebase не настроен (пустые секреты в CI / нет .env.local), сразу показываем экран входа
// с ТОЧНОЙ причиной (configError), а не generic-сообщением. Иначе приложение «зависает» на Loading…
const notConfigured = !isFirebaseConfigured || !auth || !db

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: !notConfigured, user: null, profile: null, school: null, error: '' })
  const registering = useRef(false)

  const load = useCallback(async (user) => {
    if (notConfigured) return setState({ loading: false, user: null, profile: null, school: null, error: configError })
    if (!user) return setState({ loading: false, user: null, profile: null, school: null, error: '' })
    try {
      const { profile, school } = await svc.loadProfile(user.uid)
      setState({ loading: false, user, profile, school, error: '' })
    } catch (err) {
      setState({ loading: false, user, profile: null, school: null, error: svc.explainError(err) })
    }
  }, [])

  useEffect(() => {
    if (notConfigured) return undefined
    return onAuthStateChanged(auth, (user) => {
      if (registering.current) return // профиль ещё записывается
      setState((s) => ({ ...s, loading: true }))
      load(user)
    })
  }, [load])

  const register = async (data) => {
    registering.current = true
    try {
      await svc.registerTeacher(data)
    } finally {
      registering.current = false
    }
    await load(auth.currentUser)
  }

  const value = {
    ...state,
    isTeacher: state.profile?.role === 'teacher',
    register,
    login: svc.login,
    logout: svc.logout,
    resetPassword: svc.resetPassword,
    refresh: () => load(auth.currentUser),
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
