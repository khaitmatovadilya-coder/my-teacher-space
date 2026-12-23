// Автоматическая проверка тестов. Чистые функции без Firebase, поэтому их легко тестировать.
// Сравнение без учёта регистра, лишних пробелов, точки в конце и вида апострофа
// Сокращения раскрываются с обеих сторон (I'm = I am, aren't = are not), чтобы оба варианта записи считались верными
const norm = (s) => String(s ?? '').replace(/[’‘`]/g, "'").trim().toLowerCase().replace(/[.!?,;:]+$/, '')
  .replace(/(^|\s)'m\b/g, '$1am').replace(/(^|\s)'re\b/g, '$1are').replace(/(\w)'m\b/g, '$1 am').replace(/(\w)'re\b/g, '$1 are').replace(/n't\b/g, ' not').replace(/\s+/g, ' ')
// Запись "are/'re meeting" означает два варианта: "are meeting" и "'re meeting"; " / " разделяет целые варианты
function alts(key) {
  const out = []
  String(key ?? '').split(/\s+\/\s+/).forEach((part) => {
    let combos = ['']
    part.trim().split(/\s+/).forEach((tok) => {
      const opts = tok.split('/').filter(Boolean)
      if (combos.length * opts.length <= 64) combos = combos.flatMap((c) => opts.map((o) => (c ? `${c} ${o}` : o)))
    })
    combos.forEach((c) => out.push(norm(c)))
  })
  return out.filter(Boolean)
}
export const GAP = '___'
export const gapCount = (text) => (String(text).match(/___/g) || []).length

export function describeAnswer(q, a) {
  if (a === null || a === undefined || a === '') return '(no answer)'
  if (q.type === 'mcq') return q.options[Number(a)] ?? '(no answer)'
  if (q.type === 'tf') return a === 'true' ? 'True' : 'False'
  if (q.type === 'gaps') return (a || []).map((x) => x || '—').join(' | ')
  if (q.type === 'matching') return q.pairs.map((p, i) => `${p.left} → ${(a || [])[i] || '—'}`).join('; ')
  return String(a)
}
export function describeCorrect(q) {
  if (q.type === 'mcq') return q.options[q.correctIndex]
  if (q.type === 'tf') return q.correct === 'true' ? 'True' : 'False'
  if (q.type === 'short') return q.acceptedAnswers?.length ? q.acceptedAnswers.join(' / ') : '(checked by teacher)'
  if (q.type === 'gaps') return q.gapAnswers.join(' | ')
  return q.pairs.map((p) => `${p.left} → ${p.right}`).join('; ')
}

export function gradeQuestion(q, a) {
  const max = Number(q.points) > 0 ? Number(q.points) : 1
  if (q.type === 'mcq') { const ok = a !== null && a !== undefined && a !== '' && Number(a) === q.correctIndex; return { earned: ok ? max : 0, max, correct: ok } }
  if (q.type === 'tf') { const ok = a === q.correct; return { earned: ok ? max : 0, max, correct: ok } }
  if (q.type === 'short') {
    if (!q.acceptedAnswers?.length) return { earned: 0, max, correct: null, needsReview: true }
    const ok = q.acceptedAnswers.some((x) => alts(x).includes(norm(a)))
    return { earned: ok ? max : 0, max, correct: ok }
  }
  const list = q.type === 'gaps' ? q.gapAnswers : q.pairs
  const right = list.filter((item, i) => (q.type === 'gaps' ? alts(item).includes(norm((a || [])[i])) && norm((a || [])[i]) !== '' : (a || [])[i] === item.right)).length
  return { earned: Math.round((max * right / list.length) * 100) / 100, max, correct: right === list.length }
}

export function summarize(perQuestion, passingScore) {
  const score = Math.round(perQuestion.reduce((s, x) => s + x.earned, 0) * 100) / 100
  const maxScore = perQuestion.reduce((s, x) => s + x.max, 0)
  const percent = maxScore ? Math.round((score / maxScore) * 100) : 0
  return { score, maxScore, percent, passed: percent >= (passingScore || 0), pendingReview: perQuestion.some((x) => x.needsReview) }
}

export function gradeTest(test, answers) {
  const perQuestion = test.questions.map((q) => {
    const a = answers[q.id] ?? null
    const g = gradeQuestion(q, a)
    return { qid: q.id, type: q.type, text: q.text.slice(0, 300), answerText: describeAnswer(q, a), correctAnswer: describeCorrect(q), needsReview: Boolean(g.needsReview), earned: g.earned, max: g.max, correct: g.correct }
  })
  return { perQuestion, ...summarize(perQuestion, test.passingScore) }
}

export function shuffle(arr, seed = Math.random()) {
  const a = [...arr]; let s = Math.floor(seed * 1e9) || 1
  for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
