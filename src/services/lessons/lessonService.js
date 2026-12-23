import { collection, doc, addDoc, updateDoc, getDocs, query, where, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { addMinutes, localISO, monthGrid, parseISO, weekdayIdx } from '../../utils/dates.js'
import { DAYS } from '../../utils/format.js'

export const DEFAULT_STAGES = [['Warm-up', 5], ['Revision', 10], ['Presentation', 15], ['Practice', 15], ['Production', 10], ['Homework', 5]].map(([name, minutes]) => ({ name, minutes }))

export const createLesson = (schoolId, data) =>
  addDoc(collection(db, 'lessons'), { status: 'planned', ...data, schoolId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
export function updateLesson(id, data) {
  const { id: _i, schoolId: _s, createdAt: _c, ...rest } = data
  return updateDoc(doc(db, 'lessons', id), { ...rest, updatedAt: serverTimestamp() })
}
export const setLessonStatus = (id, status) => updateDoc(doc(db, 'lessons', id), { status, updatedAt: serverTimestamp() })

// Удаляет урок вместе с его отметками посещаемости
export async function deleteLesson(schoolId, id) {
  const snap = await getDocs(query(collection(db, 'attendance'), where('schoolId', '==', schoolId), where('lessonId', '==', id)))
  const batch = writeBatch(db)
  snap.docs.forEach((d) => batch.delete(d.ref))
  batch.delete(doc(db, 'lessons', id))
  await batch.commit()
}

// Завершение урока: сохраняет пройденную тему, заметки, домашнее задание и посещаемость, обновляя историю группы.
export async function completeLesson({ schoolId, lesson, students, marks, coveredTopic, notes, homework, assignHomework }) {
  const batch = writeBatch(db)
  let homeworkId = lesson.homeworkId || ''
  if (assignHomework && homework.trim()) {
    const href = homeworkId ? doc(db, 'homework', homeworkId) : doc(collection(db, 'homework'))
    const hw = { schoolId, groupId: lesson.groupId, studentId: '', lessonDate: lesson.date, topic: coveredTopic || lesson.topic, studentsBook: '', workbook: '', pageNumber: '', exerciseNumber: '', instructions: homework.trim(), deadline: '', lessonId: lesson.id, updatedAt: serverTimestamp() }
    if (homeworkId) batch.update(href, hw); else batch.set(href, { ...hw, createdAt: serverTimestamp() })
    homeworkId = href.id
  }
  batch.update(doc(db, 'lessons', lesson.id), { status: 'completed', completedAt: serverTimestamp(), coveredTopic, completionNotes: notes, homework, homeworkId, updatedAt: serverTimestamp() })
  students.forEach((s) => batch.set(doc(db, 'attendance', `${lesson.id}_${s.id}`), {
    schoolId, lessonId: lesson.id, studentId: s.id, groupId: lesson.groupId, date: lesson.date, status: marks[s.id] || 'present', updatedAt: serverTimestamp(),
  }))
  await batch.commit()
}

// Создаёт уроки месяца по расписанию группы (дни и время из карточки группы), пропуская уже существующие
export async function generateFromSchedule({ schoolId, group, month, lessons, minutes = 60 }) {
  const [y, m] = month.split('-').map(Number)
  const have = new Set(lessons.filter((l) => l.groupId === group.id).map((l) => l.date))
  const days = new Set((group.lessonDays || []).map((d) => DAYS.indexOf(d)))
  const start = group.lessonTime || '10:00'
  const batch = writeBatch(db)
  let n = 0
  monthGrid(new Date(y, m - 1, 1)).filter((d) => d.getMonth() === m - 1 && days.has(weekdayIdx(d))).forEach((d) => {
    const date = localISO(d)
    if (have.has(date)) return
    batch.set(doc(collection(db, 'lessons')), {
      schoolId, groupId: group.id, date, startTime: start, endTime: addMinutes(start, minutes), topic: 'Lesson', grammar: '', vocabulary: '', skills: '', materials: '', homework: '', notes: '',
      stages: DEFAULT_STAGES, status: 'planned', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    n++
  })
  if (n) await batch.commit()
  return n
}
export { parseISO }
