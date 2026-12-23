import { collection, doc, addDoc, updateDoc, deleteDoc, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { gradeTest, summarize } from '../../utils/grading.js'

export const createTest = (schoolId, data) =>
  addDoc(collection(db, 'tests'), { ...data, schoolId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })

export function updateTest(id, data) {
  const { id: _i, schoolId: _s, createdAt: _c, ...rest } = data
  return updateDoc(doc(db, 'tests', id), { ...rest, updatedAt: serverTimestamp() })
}
export const deleteTest = (id) => deleteDoc(doc(db, 'tests', id))
export function duplicateTest(schoolId, test) {
  const { id: _i, schoolId: _s, createdAt: _c, updatedAt: _u, ...rest } = test
  return createTest(schoolId, { ...rest, title: `${test.title} (copy)` })
}

export async function createAttempt(schoolId, { testId, studentId, groupId, order, attemptNo }) {
  const ref = doc(collection(db, 'testAttempts'))
  const attempt = { schoolId, testId, studentId, groupId: groupId || '', status: 'in_progress', answers: {}, questionOrder: order, attemptNo, startedAtMs: Date.now() }
  await setDoc(ref, { ...attempt, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  return { id: ref.id, ...attempt }
}
export const saveAnswers = (id, answers, extra = {}) => updateDoc(doc(db, 'testAttempts', id), { answers, ...extra, updatedAt: serverTimestamp() })

// Отправка: закрывает попытку и записывает результат одной атомарной операцией.
export async function submitAttempt({ schoolId, attempt, test, answers, leaveCount = 0 }) {
  const graded = gradeTest(test, answers)
  const batch = writeBatch(db)
  batch.update(doc(db, 'testAttempts', attempt.id), { answers, leaveCount, status: 'submitted', submittedAtMs: Date.now(), updatedAt: serverTimestamp() })
  batch.set(doc(db, 'testResults', attempt.id), {
    schoolId, testId: test.id, testTitle: test.title, topic: test.topic || '', attemptId: attempt.id, attemptNo: attempt.attemptNo,
    studentId: attempt.studentId, groupId: attempt.groupId || '', ...graded, leaveCount, submittedAtMs: Date.now(),
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
  await batch.commit()
  return graded
}

// Ручная проверка: пересчитывает итог по решению учителя.
export function saveReview(result, perQuestion, passingScore) {
  const s = summarize(perQuestion, passingScore)
  return updateDoc(doc(db, 'testResults', result.id), { perQuestion, ...s, updatedAt: serverTimestamp() })
}
