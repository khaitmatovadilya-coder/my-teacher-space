import { doc, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config.js'

// Один документ = урок + ученик: база + бонусы = итог за урок
const rewardData = (schoolId, lesson, studentId, base, bonus) => ({
  schoolId, lessonId: lesson.id, studentId, groupId: lesson.groupId, date: lesson.date,
  base: Math.max(0, Number(base) || 0), bonus: Math.max(0, Number(bonus) || 0), total: Math.max(0, Number(base) || 0) + Math.max(0, Number(bonus) || 0), updatedAt: serverTimestamp(),
})
export const rewardId = (lessonId, studentId) => `${lessonId}_${studentId}`

export const setReward = ({ schoolId, lesson, studentId, base, bonus }) =>
  setDoc(doc(db, 'rewards', rewardId(lesson.id, studentId)), rewardData(schoolId, lesson, studentId, base, bonus), { merge: true })

// "Дать базу всем присутствующим": бонусы сохраняются, у отсутствующих база = 0
export async function awardBaseToAll({ schoolId, lesson, items }) {
  const batch = writeBatch(db)
  items.forEach(({ studentId, base, bonus }) => batch.set(doc(db, 'rewards', rewardId(lesson.id, studentId)), rewardData(schoolId, lesson, studentId, base, bonus), { merge: true }))
  await batch.commit()
}

// Отметка посещаемости прямо с доски (та же запись, что создаёт "Complete lesson")
export const setAttendanceMark = ({ schoolId, lesson, studentId, status }) =>
  setDoc(doc(db, 'attendance', `${lesson.id}_${studentId}`), { schoolId, lessonId: lesson.id, studentId, groupId: lesson.groupId, date: lesson.date, status, updatedAt: serverTimestamp() })

// Обнулить доллары урока: удаляет записи только у тех, у кого они есть
export async function clearLessonRewards({ lesson, studentIds }) {
  const batch = writeBatch(db)
  studentIds.forEach((id) => batch.delete(doc(db, 'rewards', rewardId(lesson.id, id))))
  await batch.commit()
}
