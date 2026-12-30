// Очистка и обнуление данных. Сначала collectCleanup показывает, сколько записей будет удалено, затем runCleanup удаляет.
import { collection, doc, getDocs, query, where, writeBatch, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'

async function fetchAll(name, schoolId) {
  const snap = await getDocs(query(collection(db, name), where('schoolId', '==', schoolId)))
  return snap.docs.map((d) => ({ id: d.id, ref: d.ref, ...d.data() }))
}
const inRange = (date, from, to) => (!from || (date || '') >= from) && (!to || (date || '') <= to)

// kind: results | statuses | attendance | rewards | reports | sessions | student | all
// f: { testId, groupId, studentId, homeworkId, from, to, month, resultIds }
export async function collectCleanup(kind, f = {}, schoolId) {
  const cache = {}
  const load = async (n) => (cache[n] ||= await fetchAll(n, schoolId))
  const out = []
  const add = (label, list) => list.forEach((x) => out.push({ ref: x.ref, label }))

  const wantsResults = ['results', 'student', 'all'].includes(kind)
  if (wantsResults) {
    const [results, attempts, claims, statuses, sessions] = await Promise.all(['testResults', 'testAttempts', 'sessionClaims', 'homeworkStatus', 'testSessions'].map(load))
    const match = (x) => (!f.testId || x.testId === f.testId) && (!f.groupId || x.groupId === f.groupId) && (!f.studentId || x.studentId === f.studentId)
    const resSel = results.filter((r) => (f.resultIds ? f.resultIds.includes(r.id) : match(r)))
    const attIds = new Set(resSel.map((r) => r.attemptId || r.id))
    const attSel = attempts.filter((a) => attIds.has(a.id) || (!f.resultIds && match(a)))
    const claimSel = claims.filter((c) => attSel.some((a) => a.sessionId === c.sessionId && a.studentId === c.studentId))
    const homeworkOf = (sid) => sessions.find((s) => s.id === sid)?.homeworkId
    const statusSel = statuses.filter((s) => s.source === 'online' && attSel.some((a) => a.studentId === s.studentId && a.sessionId && homeworkOf(a.sessionId) === s.homeworkId))
    add('Test results', resSel); add('Test attempts', attSel); add('Names locked by finished attempts (students can retake)', claimSel); add('Homework marks from online tasks', statusSel)
  }
  if (kind === 'statuses' || kind === 'student' || kind === 'all') {
    const done = new Set(out.map((o) => o.ref.path))
    const list = (await load('homeworkStatus')).filter((s) => (!f.homeworkId || s.homeworkId === f.homeworkId) && (!f.groupId || s.groupId === f.groupId) && (!f.studentId || s.studentId === f.studentId) && !done.has(s.ref.path))
    add('Homework completion marks', list)
  }
  if (kind === 'attendance' || kind === 'student' || kind === 'all') {
    add('Attendance records', (await load('attendance')).filter((a) => (!f.groupId || a.groupId === f.groupId) && (!f.studentId || a.studentId === f.studentId) && inRange(a.date, f.from, f.to)))
  }
  if (kind === 'rewards' || kind === 'student' || kind === 'all') {
    add('Dollar records', (await load('rewards')).filter((r) => (!f.groupId || r.groupId === f.groupId) && (!f.studentId || r.studentId === f.studentId) && inRange(r.date, f.from, f.to)))
  }
  if (kind === 'reports' || kind === 'all') {
    add('Saved parent reports', (await load('reports')).filter((r) => !f.month || r.month === f.month))
  }
  if (kind === 'sessions') {
    const closed = (await load('testSessions')).filter((s) => s.status === 'closed')
    const codes = new Set(closed.map((s) => s.id))
    add('Closed test sessions', closed)
    add('Session questions', (await load('testPublic')).filter((x) => codes.has(x.id)))
    add('Session answer keys', (await load('testKeys')).filter((x) => codes.has(x.id)))
  }
  const parts = {}
  out.forEach((o) => { parts[o.label] = (parts[o.label] || 0) + 1 })
  return { items: out, parts, total: out.length }
}

export async function runCleanup(items) {
  for (let i = 0; i < items.length; i += 400) {
    const batch = writeBatch(db)
    items.slice(i, i + 400).forEach((x) => batch.delete(x.ref))
    await batch.commit()
  }
  return items.length
}
export const deleteResults = async (resultIds, schoolId) => runCleanup((await collectCleanup('results', { resultIds }, schoolId)).items)

// Обнуление: запись остаётся, но все баллы становятся 0 (ученик результат не пересдаёт)
export function zeroResult(result) {
  const perQuestion = (result.perQuestion || []).map((x) => ({ ...x, earned: 0, correct: false, needsReview: false }))
  return updateDoc(doc(db, 'testResults', result.id), { perQuestion, score: 0, percent: 0, passed: false, pendingReview: false, updatedAt: serverTimestamp() })
}
