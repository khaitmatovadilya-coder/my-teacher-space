import { useEffect, useState } from 'react'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../services/firebase/config.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { explainError } from '../services/auth/authService.js'

// Живая подписка на коллекцию своей школы. Данные обновляются сами и не пропадают после F5.
export function useCollection(name) {
  const { profile } = useAuth()
  const [state, setState] = useState({ data: [], loading: true, error: '' })
  useEffect(() => {
    if (!profile?.schoolId) return undefined
    const q = query(collection(db, name), where('schoolId', '==', profile.schoolId))
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })), loading: false, error: '' }),
      (err) => setState({ data: [], loading: false, error: explainError(err) }),
    )
  }, [name, profile?.schoolId])
  return state
}
