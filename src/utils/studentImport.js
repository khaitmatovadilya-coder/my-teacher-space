// Разбор списка учеников из CSV / текста, скопированного из Excel. Чистые функции без Firebase.
import { LEVELS } from './format.js'

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
export const studentKey = (first, last) => norm(`${first} ${last}`)
// ключ колонки -> допустимые заголовки (англ. и рус.)
const HEADERS = {
  last: ['last name', 'lastname', 'surname', 'last', 'фамилия'],
  full: ['full name', 'fullname', 'student', 'ученик', 'фио', 'имя фамилия', 'фамилия имя', 'name', 'имя'],
  first: ['first name', 'firstname', 'first', 'given name', 'имя'],
  group: ['group', 'группа'],
  level: ['level', 'уровень'],
  parentName: ['parent name', 'parent', 'родитель', 'имя родителя'],
  parentContact: ['parent contact', 'contact', 'phone', 'telephone', 'тел', 'телефон', 'контакт', 'контакт родителя'],
  dateOfBirth: ['date of birth', 'birth', 'dob', 'birthday', 'дата рождения', 'день рождения'],
  notes: ['notes', 'note', 'comment', 'comments', 'заметки', 'примечание', 'комментарий'],
}
const POSITIONAL = ['first', 'last', 'group', 'level', 'parentName', 'parentContact', 'dateOfBirth', 'notes']

function splitLine(line, d) {
  const out = []
  let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++ } else q = !q } else if (c === d && !q) { out.push(cur); cur = '' } else cur += c
  }
  out.push(cur)
  return out.map((x) => x.trim())
}
function detectDelimiter(line) {
  const n = (ch) => line.split(ch).length - 1
  if (n('\t') > 0) return '\t'
  return n(';') >= n(',') && n(';') > 0 ? ';' : n(',') > 0 ? ',' : '\t'
}
export function parseDate(v) {
  const s = String(v || '').trim()
  if (!s) return { value: '' }
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (!m) { const r = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/); if (r) m = [null, r[3], r[2], r[1]] }
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    const dt = new Date(y, mo - 1, d)
    if (dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d) return { value: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` }
  }
  return { value: '', warn: `Date of birth “${s}” was not understood (use DD.MM.YYYY or YYYY-MM-DD).` }
}
function splitName(full, lastFirst) {
  const parts = String(full).trim().split(/\s+/).filter(Boolean)
  if (parts.length <= 1) return { first: parts[0] || '', last: '' }
  return lastFirst ? { first: parts.slice(1).join(' '), last: parts[0] } : { first: parts[0], last: parts.slice(1).join(' ') }
}

// opts: { groups, existing, defaultGroupId, defaultLevel, lastFirst }
export function parseStudents(text, opts) {
  const lines = String(text).replace(/\r/g, '').split('\n').filter((l) => l.trim())
  if (!lines.length) return []
  const d = detectDelimiter(lines[0])
  let rows = lines.map((l) => splitLine(l, d))
  // заголовок?
  const head = rows[0].map(norm)
  const known = head.filter((h) => Object.values(HEADERS).some((arr) => arr.includes(h))).length
  let cols = null
  let autoLastFirst = false
  if (known >= 1 && (known >= 2 || rows[0].length === 1)) {
    const hasLast = head.some((h) => HEADERS.last.includes(h))
    cols = head.map((h) => {
      if (HEADERS.last.includes(h)) return 'last'
      if (h === 'name' || h === 'имя') return hasLast ? 'first' : 'full'
      return Object.keys(HEADERS).find((k) => k !== 'full' && k !== 'first' && HEADERS[k].includes(h)) || (HEADERS.full.includes(h) ? 'full' : HEADERS.first.includes(h) ? 'first' : null)
    })
    autoLastFirst = head.includes('фио') || head.includes('фамилия имя')
    rows = rows.slice(1)
  } else if (rows[0].length === 1) cols = ['full']
  else cols = POSITIONAL
  const have = new Set((opts.existing || []).map((s) => studentKey(s.firstName, s.lastName)))
  const seen = new Set()
  return rows.map((cells, i) => {
    const get = (k) => { const idx = cols.indexOf(k); return idx >= 0 ? (cells[idx] || '').trim() : '' }
    const warnings = []
    let first = get('first'), last = get('last')
    if (cols.includes('full')) { const n = splitName(get('full'), opts.lastFirst || autoLastFirst); first = n.first; last = n.last }
    const gRaw = get('group')
    let groupId = opts.defaultGroupId || ''
    if (gRaw) {
      const g = (opts.groups || []).find((x) => norm(x.name) === norm(gRaw))
      if (g) groupId = g.id; else warnings.push(`Group “${gRaw}” does not exist; the default group is used.`)
    }
    const lRaw = get('level')
    let level = opts.defaultLevel || 'A1'
    if (lRaw) { const l = LEVELS.find((x) => norm(x) === norm(lRaw)); if (l) level = l; else warnings.push(`Level “${lRaw}” is unknown; ${level} is used.`) }
    const dob = parseDate(get('dateOfBirth'))
    if (dob.warn) warnings.push(dob.warn)
    const key = studentKey(first, last)
    let status = warnings.length ? 'warn' : 'ok'
    let note = ''
    if (!first) { status = 'error'; note = 'First name is missing.' } else if (have.has(key)) { status = 'dup'; note = 'Already in your school.' } else if (seen.has(key)) { status = 'dup'; note = 'Repeated in this list.' }
    seen.add(key)
    return { n: i + 1, firstName: first, lastName: last, groupId, level, parentName: get('parentName'), parentContact: get('parentContact'), dateOfBirth: dob.value, notes: get('notes'), warnings, status, note }
  })
}

export const TEMPLATE_CSV = '\uFEFFFirst name,Last name,Group,Level,Parent name,Parent contact,Date of birth,Notes\nAnna,Kim,Family & Friends 2,A2,Mira Kim,+77001234567,12.05.2015,\n'
// Файлы из русского Excel часто сохраняются в кодировке Windows-1251
export async function readTextFile(file) {
  const buf = await file.arrayBuffer()
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch { return new TextDecoder('windows-1251').decode(buf) }
}
