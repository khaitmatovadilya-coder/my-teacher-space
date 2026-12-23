// Лёгкие SVG-графики без внешних библиотек.
export function LineChart({ data, labels, height = 190 }) {
  const w = 560, h = height, pad = { l: 34, r: 12, t: 12, b: 26 }
  const min = 0, max = 100
  const x = (i) => pad.l + (i * (w - pad.l - pad.r)) / (data.length - 1)
  const y = (v) => pad.t + ((max - v) / (max - min)) * (h - pad.t - pad.b)
  const pts = data.map((v, i) => `${x(i)},${y(v)}`)
  const area = `M${x(0)},${h - pad.b} L${pts.join(' L')} L${x(data.length - 1)},${h - pad.b} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label="Average score trend">
      {[0, 25, 50, 75, 100].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="#ECE8E2" strokeDasharray="4 4" />
          <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#87908D">{t}</text>
        </g>
      ))}
      <path d={area} fill="#E8EAF5" opacity=".7" />
      <polyline points={pts.join(' ')} fill="none" stroke="#8F96D4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((v, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r="4.5" fill="#fff" stroke="#8F96D4" strokeWidth="2.5" />
          <text x={x(i)} y={h - 6} textAnchor="middle" fontSize="11" fill="#87908D">{labels[i]}</text>
        </g>
      ))}
    </svg>
  )
}

export function Donut({ segments, center, sub, size = 150 }) {
  const r = 52, c = 2 * Math.PI * r
  const total = segments.reduce((s, x) => s + x.value, 0) || 1
  let offset = 0
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} role="img" aria-label="Distribution">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#F1EEE9" strokeWidth="16" />
      {segments.map((s) => {
        const len = (s.value / total) * c
        const el = (
          <circle key={s.label} cx="70" cy="70" r={r} fill="none" stroke={s.color} strokeWidth="16"
            strokeDasharray={`${Math.max(len - 3, 0)} ${c}`} strokeDashoffset={-offset} strokeLinecap="round"
            transform="rotate(-90 70 70)" />
        )
        offset += len
        return el
      })}
      <text x="70" y="68" textAnchor="middle" fontSize="24" fontWeight="800" fill="#30383D">{center}</text>
      <text x="70" y="86" textAnchor="middle" fontSize="11" fill="#87908D">{sub}</text>
    </svg>
  )
}
