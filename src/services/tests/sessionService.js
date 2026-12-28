// Сессии тестов: учитель открывает тест для группы, ученики входят по коду без паролей.
// Три документа на сессию: testSessions (настройки + список группы), testPublic (вопросы БЕЗ ответов),
// testKeys (ключ ответов; ученик может прочитать его только после завершения теста).
import { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { gradeTest, shuffle } from '../../utils/grading.js'
import { fullName } from '../../utils/format.js'

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function newCode() {
  const a = new Uint32Array(8)
  crypto.getRandomValues(a)
  return Array.from(a, (n) => ALPHA[n % ALPHA.length]).join('')
}
export const joinUrl = (code) => `${window.location.href.split('#')[0]}#/join/${code}`

export function publicQuestion(q) {
  const base = { id: q.id, type: q.type, text: q.text, instruction: q.instruction || '', ...(q.image ? { image: q.image } : {}), ...(q.passage ? { passage: q.passage } : {}), ...(q.audioUrl ? { audioUrl: q.audioUrl } : {}) }
  if (q.type === 'mcq' || q.type === 'multi') return { ...base, options: q.options }
  if (q.type === 'matching') return { ...base, pairs: q.pairs.map((p) => ({ left: p.left })), rights: shuffle(q.pairs.map((p) => p.right)) }
  if (q.type === 'order') return { ...base, pool: shuffle(q.items) }
  if (q.type === 'dropdown') return { ...base, gaps: q.gaps.map((g) => ({ options: g.options })) }
  if (q.type === 'bank') return { ...base, bank: shuffle(q.bank) }
  return base // gaps/short/essay/tf: ответы не передаются
}

export async function createSession(schoolId, test, group, students, opts = {}) {
  const code = newCode()
  const hw = opts.kind === 'homework'
  const roster = students.filter((s) => s.status === 'active' && s.groupId === group.id && (!opts.studentId || s.id === opts.studentId)).map((s) => ({ id: s.id, name: fullName(s) }))
  const batch = writeBatch(db)
  batch.set(doc(db, 'testSessions', code), {
    code, schoolId, testId: test.id, testTitle: test.title, topic: test.topic || '', groupId: group.id, groupName: group.name,
    status: 'open', roster, rosterIds: roster.map((r) => r.id), questionCount: test.questions.length,
    timeLimit: hw ? 0 : test.timeLimit || 0, uiLanguage: test.uiLanguage || 'ru', maxLeaves: hw ? 0 : test.maxLeaves || 3, randomOrder: Boolean(test.randomOrder),
    ...(hw ? { kind: 'homework', homeworkId: opts.homeworkId, hwPass: opts.hwPass || 70, deadline: opts.deadline || '' } : {}),
    passingScore: hw ? opts.hwPass || 70 : test.passingScore, showCorrect: test.showCorrect !== false, showResultsImmediately: hw ? true : test.showResultsImmediately !== false,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
  batch.set(doc(db, 'testPublic', code), { schoolId, questions: test.questions.map(publicQuestion), createdAt: serverTimestamp() })
  batch.set(doc(db, 'testKeys', code), { schoolId, questions: test.questions, createdAt: serverTimestamp() })
  await batch.commit()
  return code
}
export const setSessionStatus = (code, status) => updateDoc(doc(db, 'testSessions', code), { status, updatedAt: serverTimestamp() })
export async function deleteSession(code) {
  const batch = writeBatch(db)
  ;['testSessions', 'testPublic', 'testKeys'].forEach((c) => batch.delete(doc(db, c, code)))
  await batch.commit()
}
// Сбросить ученика (например, зашёл с другого устройства): удаляет его попытку и "занятое имя"
export async function resetStudent(code, studentId, attemptId) {
  if (attemptId) await deleteDoc(doc(db, 'testAttempts', attemptId))
  await deleteDoc(doc(db, 'sessionClaims', `${code}_${studentId}`)).catch(() => {})
}

// Официальный результат считает учитель по сохранённым ответам и ключу (а не ученик).
const inFlight = new Set()
export async function syncResults({ schoolId, attempts, results, sessions }) {
  const have = new Set(results.map((r) => r.id))
  const keys = {}
  for (const a of attempts.filter((x) => x.sessionId && x.status === 'submitted' && !have.has(x.id) && !inFlight.has(x.id))) {
    inFlight.add(a.id)
    try {
      const sess = sessions.find((s) => s.id === a.sessionId)
      keys[a.sessionId] ||= (await getDoc(doc(db, 'testKeys', a.sessionId))).data()
      if (!sess || !keys[a.sessionId]) { inFlight.delete(a.id); continue }
      const graded = gradeTest({ questions: keys[a.sessionId].questions, passingScore: sess.passingScore }, a.answers || {})
      await setDoc(doc(db, 'testResults', a.id), {
        schoolId, testId: a.testId, testTitle: sess.testTitle, topic: sess.topic || '', attemptId: a.id, attemptNo: 1, sessionId: a.sessionId,
        studentId: a.studentId, groupId: a.groupId || '', ...graded, leaveCount: a.leaveCount || 0, submittedAtMs: a.submittedAtMs || Date.now(),
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })
      // Домашнее задание, выполненное онлайн: статус в трекере ставится автоматически по результату
      if (sess.kind === 'homework' && sess.homeworkId) {
        const status = graded.pendingReview ? 'not_checked' : graded.percent >= (sess.hwPass || 70) ? 'completed' : 'partial'
        await setDoc(doc(db, 'homeworkStatus', `${sess.homeworkId}_${a.studentId}`), {
          schoolId, homeworkId: sess.homeworkId, studentId: a.studentId, groupId: a.groupId || '', status, source: 'online', score: graded.percent, updatedAt: serverTimestamp(),
        }, { merge: true })
      }
    } catch (e) { inFlight.delete(a.id); console.error('Result sync failed', e) }
  }
}

// ---------- сторона ученика ----------
export async function loadJoinContext(code, uid) {
  const sess = await getDoc(doc(db, 'testSessions', code))
  if (!sess.exists()) return null
  const [pub, att] = await Promise.all([getDoc(doc(db, 'testPublic', code)), getDoc(doc(db, 'testAttempts', `${code}_${uid}`))])
  return { session: sess.data(), pub: pub.data(), attempt: att.exists() ? { id: att.id, ...att.data() } : null }
}
export async function startAttempt({ session, pub, student, uid }) {
  const code = session.code
  await setDoc(doc(db, 'sessionClaims', `${code}_${student.id}`), { sessionId: code, studentId: student.id, uid, schoolId: session.schoolId, createdAt: serverTimestamp() })
  const ids = pub.questions.map((q) => q.id)
  const attempt = {
    schoolId: session.schoolId, sessionId: code, testId: session.testId, studentId: student.id, studentName: student.name, groupId: session.groupId, uid,
    status: 'in_progress', answers: {}, questionOrder: session.randomOrder ? shuffle(ids) : ids, attemptNo: 1, startedAtMs: Date.now(),
    leaveCount: 0, currentIndex: 0, answeredCount: 0, lastSeenMs: Date.now(),
  }
  const id = `${code}_${uid}`
  await setDoc(doc(db, 'testAttempts', id), { ...attempt, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  return { id, ...attempt }
}
export const saveProgress = (id, data) => updateDoc(doc(db, 'testAttempts', id), { ...data, lastSeenMs: Date.now(), updatedAt: serverTimestamp() })
export const submitStudent = (id, data) => updateDoc(doc(db, 'testAttempts', id), { ...data, status: 'submitted', submittedAtMs: Date.now(), lastSeenMs: Date.now(), updatedAt: serverTimestamp() })
export const getKey = async (code) => (await getDoc(doc(db, 'testKeys', code))).data()
export const gradeWithKey = (key, session, answers) => gradeTest({ questions: key.questions, passingScore: session.passingScore }, answers)
