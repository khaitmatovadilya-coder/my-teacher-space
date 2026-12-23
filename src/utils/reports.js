// Сбор данных и тексты отчётов для родителей. Чистые функции без Firebase.
export const DEFAULT_CRITERIA = {
  attendance: { green: 90, yellow: 75 },
  homework: { green: 85, yellow: 60 },
  tests: { green: 80, yellow: 60 },
}
export const RATING_STATUS = { excellent: 'green', attention: 'yellow', improve: 'red' }
export const TEACHER_AREAS = ['dictation', 'speaking', 'writing', 'classroom']
export const DOT = { green: '🟢', yellow: '🟡', red: '🔴' }

export const monthOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
export const currentMonth = () => monthOf(Date.now())
export const statusFor = (area, v, c) => (v == null ? null : v >= c[area].green ? 'green' : v >= c[area].yellow ? 'yellow' : 'red')

export function computeHomework(student, homework, statuses, month) {
  const mine = homework.filter((h) => (h.lessonDate || '').startsWith(month) && (h.studentId === student.id || (!h.studentId && h.groupId === student.groupId)))
  if (!mine.length) return null
  const st = Object.fromEntries(statuses.map((s) => [s.id, s.status]))
  const n = { completed: 0, partial: 0, notCompleted: 0, notChecked: 0 }
  mine.forEach((h) => {
    const v = st[`${h.id}_${student.id}`] || 'not_checked'
    if (v === 'completed') n.completed++; else if (v === 'partial') n.partial++; else if (v === 'not_completed') n.notCompleted++; else n.notChecked++
  })
  const checked = n.completed + n.partial + n.notCompleted
  return { total: mine.length, ...n, checked, percent: checked ? Math.round(((n.completed + 0.5 * n.partial) / checked) * 100) : null }
}
export function computeAttendance(student, attendance, month) {
  const mine = attendance.filter((a) => a.studentId === student.id && (a.date || '').startsWith(month))
  return mine.length ? { present: mine.filter((a) => a.status !== 'absent').length, total: mine.length, source: 'auto' } : null
}
export function computeTests(student, results, month) {
  const items = results.filter((r) => r.studentId === student.id && !r.pendingReview && r.submittedAtMs && monthOf(r.submittedAtMs) === month)
    .sort((a, b) => a.submittedAtMs - b.submittedAtMs).map((r) => ({ title: r.testTitle, percent: r.percent }))
  return items.length ? { items, average: Math.round(items.reduce((s, i) => s + i.percent, 0) / items.length) } : null
}

const T = {
  en: { title: 'Progress report', group: 'Group', level: 'Level', period: 'Period', noData: 'No data recorded this month.', teacherSays: 'teacher’s assessment',
    attendance: 'Attendance', homework: 'Homework', tests: 'Test results', dictation: 'Dictation', speaking: 'Speaking', writing: 'Writing', classroom: 'Classroom activity',
    strengths: 'Strengths', improve: 'Areas to improve', comment: 'Teacher’s comment', recommendations: 'Recommendations',
    green: 'Excellent progress', yellow: 'Needs attention', red: 'Needs improvement', average: 'average', lessons: (p, t, pc) => `${p} of ${t} lessons (${pc}%)`,
    hw: (h) => `${h.percent}% (${h.checked} of ${h.total} checked: ${h.completed} completed, ${h.partial} partly, ${h.notCompleted} not done)`, hwNone: (h) => `${h.total} assigned, not checked yet`, legend: 'Green: excellent progress. Yellow: needs attention. Red: needs improvement.' },
  ru: { title: 'Отчёт об успеваемости', group: 'Группа', level: 'Уровень', period: 'Период', noData: 'За этот месяц данных нет.', teacherSays: 'оценка преподавателя',
    attendance: 'Посещаемость', homework: 'Домашние задания', tests: 'Результаты тестов', dictation: 'Диктанты', speaking: 'Говорение', writing: 'Письмо', classroom: 'Работа на уроке',
    strengths: 'Сильные стороны', improve: 'Над чем поработать', comment: 'Комментарий преподавателя', recommendations: 'Рекомендации',
    green: 'Отличный прогресс', yellow: 'Требует внимания', red: 'Нужно подтянуть', average: 'в среднем', lessons: (p, t, pc) => `${p} из ${t} занятий (${pc}%)`,
    hw: (h) => `${h.percent}% (проверено ${h.checked} из ${h.total}: выполнено ${h.completed}, частично ${h.partial}, не выполнено ${h.notCompleted})`, hwNone: (h) => `задано ${h.total}, пока не проверено`, legend: 'Зелёный: отличный прогресс. Жёлтый: требует внимания. Красный: нужно подтянуть.' },
}
export const monthLabel = (month, lang) => new Date(`${month}-01T00:00:00`).toLocaleString(lang === 'ru' ? 'ru' : 'en', { month: 'long', year: 'numeric' })

export function areaStatuses(r) {
  const c = r.criteria || DEFAULT_CRITERIA
  const att = r.attendance && r.attendance.total > 0 ? Math.round((r.attendance.present / r.attendance.total) * 100) : null
  const out = { attendance: att == null ? null : statusFor('attendance', att, c), homework: statusFor('homework', r.homework?.percent ?? null, c), tests: statusFor('tests', r.tests?.average ?? null, c) }
  TEACHER_AREAS.forEach((k) => { out[k] = RATING_STATUS[r.ratings?.[k]?.rating] || null })
  return out
}

// Единая структура отчёта: из неё делаются обычный текст, текст для WhatsApp и печатная версия
export function reportLines(r, lang) {
  const t = T[lang] || T.en, st = areaStatuses(r)
  const att = r.attendance && r.attendance.total > 0 ? t.lessons(r.attendance.present, r.attendance.total, Math.round((r.attendance.present / r.attendance.total) * 100)) : null
  const hw = r.homework ? (r.homework.percent == null ? t.hwNone(r.homework) : t.hw(r.homework)) : null
  const ts = r.tests ? `${r.tests.items.map((i) => `${i.title} (${i.percent}%)`).join(', ')}; ${t.average} ${r.tests.average}%` : null
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1)
  const teacher = (k) => { const x = r.ratings?.[k]; return x?.rating ? (x.note ? `${x.note} (${t.teacherSays})` : cap(t.teacherSays)) : null }
  const rows = [['attendance', att], ['homework', hw], ['tests', ts], ...TEACHER_AREAS.map((k) => [k, teacher(k)])]
    .map(([k, text]) => ({ key: k, label: t[k], text: text || t.noData, status: text ? st[k] : null, statusLabel: text && st[k] ? t[st[k]] : '' }))
  const f = r.feedback || {}
  return {
    title: `${t.title}: ${r.studentName}`,
    header: [[t.group, r.groupName || '—'], [t.level, r.level || '—'], [t.period, monthLabel(r.month, lang)]],
    rows, blocks: [['strengths', f.strengths], ['improve', f.improve], ['comment', f.comment], ['recommendations', f.recommendations]].filter(([, v]) => v && v.trim()).map(([k, v]) => [t[k], v.trim()]), legend: t.legend,
  }
}
export function toPlain(r, lang) {
  const L = reportLines(r, lang)
  return [L.title, ...L.header.map(([a, b]) => `${a}: ${b}`), '', ...L.rows.map((x) => `${x.label}: ${x.text}${x.statusLabel ? ` — ${x.statusLabel}` : ''}`), ...L.blocks.flatMap(([a, b]) => ['', `${a}: ${b}`])].join('\n')
}
export function toWhatsApp(r, lang) {
  const L = reportLines(r, lang)
  return [`*${L.title}*`, ...L.header.map(([a, b]) => `${a}: ${b}`), '', ...L.rows.map((x) => `${x.status ? DOT[x.status] : '⚪'} *${x.label}:* ${x.text}${x.statusLabel ? ` — ${x.statusLabel}` : ''}`), ...L.blocks.flatMap(([a, b]) => ['', `*${a}:*`, b])].join('\n')
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
export function toPrintHtml(r, lang, school) {
  const L = reportLines(r, lang)
  const color = { green: '#7FA383', yellow: '#D9B98F', red: '#D98F9F' }
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(L.title)}</title><style>
body{font-family:Arial,Helvetica,sans-serif;color:#30383D;margin:32px;line-height:1.45}h1{font-size:22px;margin:0 0 4px}.school{color:#87908D;margin-bottom:14px}
.head{background:#E8EFE7;border-radius:10px;padding:10px 14px;margin:12px 0}table{width:100%;border-collapse:collapse;margin:10px 0}td{border-top:1px solid #ECE8E2;padding:8px 6px;vertical-align:top}
td.l{width:26%;font-weight:700}.dot{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px}h2{font-size:15px;margin:16px 0 4px}p{margin:0;white-space:pre-wrap}.leg{color:#87908D;font-size:12px;margin-top:18px}</style></head><body>
<h1>${esc(L.title)}</h1><div class="school">${esc(school || '')}</div>
<div class="head">${L.header.map(([a, b]) => `<b>${esc(a)}:</b> ${esc(b)}`).join(' &nbsp;·&nbsp; ')}</div>
<table>${L.rows.map((x) => `<tr><td class="l">${esc(x.label)}</td><td>${esc(x.text)}</td><td>${x.status ? `<span class="dot" style="background:${color[x.status]}"></span>${esc(x.statusLabel)}` : ''}</td></tr>`).join('')}</table>
${L.blocks.map(([a, b]) => `<h2>${esc(a)}</h2><p>${esc(b)}</p>`).join('')}<div class="leg">${esc(L.legend)}</div></body></html>`
}
export function printHtml(html) {
  const f = document.createElement('iframe')
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(f)
  const d = f.contentWindow.document
  d.open(); d.write(html); d.close()
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 3000) }, 300)
}
