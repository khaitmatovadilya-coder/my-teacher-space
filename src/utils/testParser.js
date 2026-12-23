// Разбор теста из текста PDF. Чистые функции (без браузера), чтобы их можно было проверить отдельно.
const GAP_TOKEN = '\u2983'
const MIN_GAP = 24 // промежуток шире этого в строке считаем пропуском (нарисованной линией)
export const gapCount = (t) => (String(t).match(/___/g) || []).length
export const uid = () => `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const normApos = (s) => String(s).replace(/[’‘`]/g, "'")

const SKIP = [/^(Name|Class|Date)\b/i, /PHOTOCOPIABLE/i, /©/, /PREPARE SECOND/i, /^\d{2}$/, /ANSWER KEY/i]
const keepLine = (l) => l.text && !SKIP.some((r) => r.test(l.text))

// Страница -> колонки (двухколоночная вёрстка определяется автоматически)
export function pageToColumns(page) {
  const items = page.items.filter((i) => i.str.trim() !== '' && !/^0\d$/.test(i.str.trim()))
  const mid = page.width / 2
  const crossing = items.filter((i) => i.x < mid - 8 && i.x + i.w > mid + 8).length
  const two = items.length > 20 && crossing / items.length < 0.12 && items.some((i) => i.x > mid + 20)
  return two ? [items.filter((i) => i.x < mid), items.filter((i) => i.x >= mid)] : [items]
}

export function toLines(items, markGaps) {
  const rows = []
  ;[...items].sort((a, b) => a.y - b.y || a.x - b.x).forEach((it) => {
    const r = rows.find((x) => Math.abs(x.y - it.y) < 6)
    if (r) r.items.push(it); else rows.push({ y: it.y, items: [it] })
  })
  rows.sort((a, b) => a.y - b.y)
  return rows.map((r) => {
    const its = r.items.sort((a, b) => a.x - b.x)
    let text = '', prev = null
    its.forEach((it) => {
      if (prev) {
        const gap = it.x - (prev.x + prev.w)
        if (markGaps && gap > MIN_GAP) text += ` ${GAP_TOKEN} `
        else if (gap > 0.5) text += ' '
      }
      text += it.str; prev = it
    })
    return { y: r.y, x0: its[0].x, x1: Math.max(...its.map((i) => i.x + i.w)), text: text.replace(/\s+/g, ' ').trim() }
  }).filter(keepLine)
}

function finalize(q) {
  const t = q.text.replace(/\s+/g, ' ').trim()
  const gaps = (t.match(new RegExp(GAP_TOKEN, 'g')) || []).length
  const tidy = t.replace(new RegExp(`\\s*${GAP_TOKEN}\\s*`, 'g'), ' ___ ').replace(/ ___ ([.,!?;:])/g, ' ___$1').trim()
  if (/_ _|_{2,}/.test(t)) return { ...q, type: 'short', text: t.replace(new RegExp(GAP_TOKEN, 'g'), '').replace(/\s+/g, ' ').trim() }
  if (gaps > 0) return { ...q, type: 'gaps', text: tidy }
  return { ...q, type: 'short', text: t }
}

// pages: [{ width, items: [{ str, x, y, w }] }] -> { title, questions }
export function parseTestPages(pages) {
  let title = '', section = '', ex = null, cur = null, curX1 = 0
  const qs = []
  pages.forEach((page) => pageToColumns(page).forEach((col) => {
    const lines = toLines(col, true)
    if (!lines.length) return
    const colLeft = Math.min(...lines.map((l) => l.x0))
    const colRight = Math.max(...lines.map((l) => l.x1))
    lines.forEach((l) => {
      const rel = l.x0 - colLeft
      if (/UNIT\s+\d+\s+TEST/i.test(l.text)) { title = title || l.text; return }
      if (/^[A-Z][A-Z ]{3,}$/.test(l.text)) { section = l.text; ex = null; cur = null; return }
      const m = l.text.match(/^(\d{1,2})\s+(.*)$/)
      if (m && rel < 8) { ex = { no: +m[1], instruction: m[2], section }; cur = null; return }
      if (m && rel < 32 && ex) { cur = { ex: ex.no, no: +m[1], section: ex.section, instruction: ex.instruction, text: m[2] }; qs.push(cur); curX1 = l.x1; return }
      const lead = cur && rel > 60 ? `${GAP_TOKEN} ` : ''
      // короткая строка внутри вопроса, за которой идёт продолжение: в конце строки был пропуск
      const trail = cur && !lead && curX1 < colRight - 55 ? ` ${GAP_TOKEN}` : ''
      if (cur) { cur.text += `${trail} ${lead}${l.text}`; curX1 = l.x1 }
      else if (ex) ex.instruction += ` ${l.text.replace(new RegExp(GAP_TOKEN, 'g'), ' ')}`
    })
  }))
  return { title: title.replace(/\s+/g, ' ').trim(), questions: qs.map(finalize) }
}

// Ключ ответов: строки вида "1" (номер упражнения) и "1 back" (номер вопроса и ответ)
export function parseKeyLines(lines) {
  const map = {}
  let ex = null, cur = null
  lines.map((l) => l.trim()).filter(Boolean).forEach((line) => {
    if (/^\d{1,2}$/.test(line)) { ex = +line; cur = null; return }
    if (/^[A-Z][A-Z ]{3,}$/.test(line)) return
    const m = line.match(/^(\d{1,2})\s+(.+)$/)
    if (m && ex !== null) { (map[ex] ||= {})[+m[1]] = m[2]; cur = [ex, +m[1]]; return }
    if (cur) map[cur[0]][cur[1]] += ` ${line}`
  })
  return map
}
export const keyPagesToLines = (pages) => pages.flatMap((p) => pageToColumns(p).flatMap((c) => toLines(c, false).map((l) => l.text)))

// Если в ключе записано целое предложение, слова для пропусков вычисляются сравнением с вопросом
export function deriveGaps(text, key) {
  return deriveWith(text, key, false) || deriveWith(text, key, true)
}
function deriveWith(text, key, blankOuter) {
  const nk = normApos(key), lk = nk.toLowerCase()
  const pcs = text.split('___').map((p) => normApos(p).trim().toLowerCase())
  if (blankOuter) { pcs[0] = ''; pcs[pcs.length - 1] = '' }
  let pos = 0
  const ans = []
  for (let i = 0; i < pcs.length; i++) {
    const p = pcs[i]
    if (p === '') {
      if (i === 0) continue
      if (i === pcs.length - 1) { ans.push(nk.slice(pos).trim()); break }
      return null
    }
    const idx = lk.indexOf(p, pos)
    if (idx < 0) return null
    if (i > 0) ans.push(nk.slice(pos, idx).trim())
    pos = idx + p.length
  }
  return ans.length === pcs.length - 1 && ans.every(Boolean) ? ans : null
}

export function applyKey(qs, map) {
  return qs.map((q) => {
    const k = map[q.ex]?.[q.no]
    if (k === undefined) return { ...q, warn: 'No answer found in the key.' }
    if (q.type === 'gaps') {
      const d = deriveGaps(q.text, k)
      if (d) return { ...q, gapAnswers: d }
      const n = gapCount(q.text)
      if (n === 1) return { ...q, gapAnswers: [k] }
      return { ...q, gapAnswers: Array(n).fill(''), warn: `${n} gaps but the key says: “${k}”. Fill in the answers.` }
    }
    return { ...q, acceptedAnswers: [k] }
  })
}

export function buildDraft(parsed, keyMap) {
  const withKey = keyMap && Object.keys(keyMap).length ? applyKey(parsed.questions, keyMap) : parsed.questions
  const questions = withKey.map(({ ex, no, section, ...q }) => ({
    id: uid(), instruction: q.instruction, section, text: q.text, type: q.type,
    ...(q.type === 'gaps' ? { gapAnswers: q.gapAnswers || Array(gapCount(q.text)).fill('') } : { acceptedAnswers: q.acceptedAnswers || [] }),
    ...(q.warn ? { warn: q.warn } : {}),
  }))
  return { title: parsed.title, questions }
}
