export const pad = (n) => String(n).padStart(2, '0')
export const localISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseISO = (s) => new Date(`${s}T00:00:00`)
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const weekdayIdx = (d) => (d.getDay() + 6) % 7 // понедельник = 0
export const startOfWeek = (d) => addDays(d, -weekdayIdx(d))
export const monthGrid = (d) => { const s = startOfWeek(new Date(d.getFullYear(), d.getMonth(), 1)); return Array.from({ length: 42 }, (_, i) => addDays(s, i)) }
export const toMinutes = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m }
export const addMinutes = (t, m) => { const tot = Math.min(toMinutes(t) + m, 23 * 60 + 59); return `${pad(Math.floor(tot / 60))}:${pad(tot % 60)}` }
export const fmtDay = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
export const fmtMonth = (d) => d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
