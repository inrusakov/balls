import { level, radius } from './life.js'
const tau = 2 * Math.PI
const hue = (id) => [326, 178, 42, 263, 100, 12][id % 6] + Math.floor(id / 6) * 137.508
const pigment = (id, l = 58) => 'hsl(' + hue(id) + ' 95% ' + l + '%)'
function oval(c, x, y, rx, ry, color, angle = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, tau)
  c.fill()
}
function gel(c, id) {
  const g = c.createRadialGradient(-0.36, -0.47, 0.05, 0, 0, 1.14)
  for (const [p, l] of [
    [0, 92],
    [0.32, 68],
    [0.74, 46],
    [0.92, 31],
    [1, 79],
  ])
    g.addColorStop(p, pigment(id, l))
  return g
}
export function cell(c, b, x, y, size, t) {
  const id = b.id,
    type = id % 6,
    L = level(b.power),
    phase = t * 6 + b.phase
  const bite = Math.max(0, 1 - (t - b.bite) * 4),
    hit = Math.max(0, 1 - (t - b.hurt) * 5)
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.lineCap = 'round'
  const body = gel(c, id)
  c.rotate(b.angle)
  c.scale(1 + 0.15 * bite - 0.13 * hit, 1 + Math.sin(phase) * 0.047)
  const tails = [2, 3, 1, 1, 4, 2][type]
  for (let j = 0; j < tails; j++) {
    const k = j - (tails - 1) / 2
    const sway = 0.34 * Math.sin(phase + 2 * j)
    c.beginPath()
    c.moveTo(-0.6, 0.24 * k)
    c.bezierCurveTo(
      -1.3,
      sway + 0.28 * k,
      -1.47,
      -sway + 0.5 * k,
      -1.89 + 0.14 * Math.abs(k),
      sway + 0.52 * k,
    )
    c.lineWidth = 0.11
    c.strokeStyle = pigment(id, 44)
    c.stroke()
    c.lineWidth = 0.046
    c.strokeStyle = pigment(id, 85)
    c.stroke()
    oval(c, -1.89 + 0.14 * Math.abs(k), sway + 0.52 * k, 0.08, 0.08, pigment(id, 76))
  }
  const fins = type === 1 || type === 4 ? 2 : 1
  for (const sign of [-1, 1]) {
    for (let j = 0; j < fins; j++) {
      const a = sign * (0.75 + 0.3 * Math.cos(phase + j))
      oval(c, -0.38 + j * 0.52, sign * 0.77, 0.52, 0.205, pigment(id, 70), -a)
      oval(c, -0.38 + j * 0.52, sign * 0.77, 0.42, 0.095, pigment(id, 52), -a)
    }
    if (L >= 2 || type === 5) {
      c.fillStyle = '#ffedaf'
      c.beginPath()
      c.moveTo(0.4, sign * 0.43)
      c.quadraticCurveTo(0.84, sign * 0.95, 1.42, sign * (0.5 + bite * 0.2))
      c.lineTo(0.64, sign * 0.44)
      c.fill()
    }
  }
  const spikes = (type === 0 ? 10 : type === 3 ? 6 : 0) + (L >= 3 ? 7 : 0)
  for (let j = 0; j < spikes; j++) {
    const a = 1 + (j * (tau - 2)) / (spikes - 1)
    const len = 1.18 + 0.09 * Math.sin(phase + j)
    c.strokeStyle = pigment(id, 72)
    c.lineWidth = 0.08
    c.beginPath()
    c.moveTo(0.55 * Math.cos(a), 0.55 * Math.sin(a))
    c.lineTo(len * Math.cos(a), len * Math.sin(a))
    c.stroke()
    oval(c, len * Math.cos(a), len * Math.sin(a), 0.085, 0.085, L === 4 ? '#ffe562' : pigment(id, 82))
  }
  c.beginPath()
  for (let j = 0; j <= 64; j++) {
    const a = (j * tau) / 64
    const wave = 1 + [0.04, 0.02, 0.085, 0.12, 0.04, 0.06][type] * Math.cos((type + 3) * a + phase * 0.41)
    c.lineTo(
      Math.cos(a) * wave * (type === 1 ? 1.18 : 1),
      Math.sin(a) * wave * (type === 1 ? 0.71 : type === 4 ? 0.82 : 0.94),
    )
  }
  c.closePath()
  c.fillStyle = hit > 0.4 ? '#ff8b89' : body
  c.fill()
  c.lineWidth = 0.055
  c.strokeStyle = L === 4 ? '#ffde72' : pigment(id, 83)
  c.stroke()
  for (let i = 0; i < 6; i++)
    oval(
      c,
      -0.46 + 0.21 * Math.cos(i * 3),
      0.49 * Math.sin(i * 2),
      0.083,
      0.076,
      i % 2 ? '#ffffff93' : '#ffb949',
    )
  oval(c, 0.84, 0, 0.135 + 0.23 * bite, 0.27 + 0.1 * bite, '#401338')
  oval(c, 0.9, 0, 0.06 + 0.1 * bite, 0.165, '#fa6281')
  const eyes = [2, 1, 3, 2, 2, 1][type]
  for (let i = 0; i < eyes; i++) {
    const offset = i - (eyes - 1) / 2
    const ex = type === 3 ? 0.79 : 0.32 - 0.18 * Math.abs(offset),
      ey = offset * (type === 3 ? 1.18 : 0.68)
    const s = eyes === 1 ? 0.48 : 0.31
    if (type === 3) {
      c.strokeStyle = pigment(id, 52)
      c.lineWidth = 0.2
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(ex, ey)
      c.stroke()
    }
    oval(c, ex, ey, s + 0.044, s + 0.044, pigment(id, 30))
    oval(c, ex, ey, s, s, 'white')
    oval(c, ex + s * 0.25, ey, 0.72 * s, 0.72 * s, '#073455')
    oval(c, ex + s * 0.3, ey, 0.5 * s, 0.5 * s, '#080e28')
    oval(c, ex + 0.42 * s, ey - 0.26 * s, 0.21 * s, 0.21 * s, 'white')
  }
  c.restore()
}
export function avatar(id) {
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 80
  canvas.className = 'microbe'
  cell(canvas.getContext('2d'), { id, angle: 0, power: 12, phase: id, bite: -2, hurt: -2 }, 54, 40, 26, 0)
  return canvas
}
function pill(c, x, y, w, h, color) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, 7)
  c.fill()
}
export function draw(canvas, r) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const c = canvas.getContext('2d'),
    dpr = Math.min(2, devicePixelRatio * (canvas.currentCSSZoom || 1), Math.sqrt(3200000 / (w * h)))
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  const t = r.time,
    live = r.balls.filter((b) => !b.dead)

  const pad = Math.min(w > 780 ? Math.min(78, Math.max(52, h * 0.08)) : 48, w * 0.09, h * 0.11)
  const base = Math.min((w - 2 * pad) / r.w, (h - 2 * pad) / r.h)
  const xs = live.map((b) => b.x),
    ys = live.map((b) => b.y)
  if (r.buff) {
    xs.push(r.buff.x)
    ys.push(r.buff.y)
  }
  const lo = Math.min(...xs),
    hi = Math.max(...xs),
    up = Math.min(...ys),
    down = Math.max(...ys)
  const prev = r.camera
  const blend = prev ? 1 - Math.exp(-2.2 * (t - prev.t)) : 1
  const focus = Math.min(1, Math.max(0, (t - 9) / 12))
  const cx = (lo + hi) / 2,
    cy = (up + down) / 2
  const x0 = prev?.x ?? r.w / 2,
    y0 = prev?.y ?? r.h / 2
  const x = x0 + (r.w / 2 + (cx - r.w / 2) * focus - x0) * blend
  const y = y0 + (r.h / 2 + (cy - r.h / 2) * focus - y0) * blend
  const room = Math.min(
    (w / 2 - pad) / Math.max(1, hi - x + 72 * focus, x - lo + 72 * focus),
    (h / 2 - pad) / Math.max(1, down - y + 72 * focus, y - up + 72 * focus),
  )
  const from = prev?.scale ?? base
  const scale = Math.min(room, from + (Math.min(room, base * (1 + 2 * focus)) - from) * blend)
  r.camera = { x, y, t, scale }
  const X = (v) => w / 2 + (v - x) * scale,
    Y = (v) => h / 2 + (v - y) * scale
  const factor = Math.min(1, Math.sqrt(9 / live.length))
  const size = (b) =>
    Math.min(
      pad * 0.97 + Math.min(18, Math.max(0, scale / base - 1) * 9),
      Math.max(
        (w > 780 ? Math.min(30, Math.max(19, h * 0.03)) : 14) * factor,
        radius(b.power) * scale * (w > 780 ? 1.06 : 0.91),
      ),
    )
  for (let i = 0; i < 52; i++) {
    const x = (i * 179.53 + t * 2) % w,
      y = h - ((i * 73.9 + t * (3 + (i % 6))) % h)
    oval(c, x, y, 1 + (i % 4), 1 + (i % 4), '#a4efff28')
  }
  function badge(x, y, k) {
    c.save()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '18px sans-serif'
    const color = ['#ff8663', '#6adfff', '#7affac'][k]
    c.shadowColor = color
    c.shadowBlur = 14
    oval(c, x, y, 17, 17, color)
    oval(c, x, y, 14, 14, '#10203e')
    c.fillText(['🐾', '🛡️', '🩹'][k], x, y)
    c.restore()
  }
  if (r.buff) badge(X(r.buff.x), Y(r.buff.y), r.buff.kind)
  for (const f of r.food) {
    if (f.ready > t) continue
    const x = X(f.x),
      y = Y(f.y),
      s = (f.value === 3 ? 5 : 3) * (0.94 + 0.1 * Math.sin(t * 3 + x)) * Math.max(0.65, factor)
    const gold = f.value === 3
    oval(c, x, y, s * 2, s * 2, gold ? '#ffaf372f' : '#a9ff8130')
    oval(c, x, y, s, s, gold ? '#ffb42c' : '#94ef74')
    oval(c, x - s * 0.23, y - s * 0.28, s * 0.45, s * 0.4, '#fffada')
  }
  for (const b of live) {
    const x = X(b.x),
      y = Y(b.y),
      s = size(b)
    const u = t - b.grow
    if (u < 0.7) {
      c.globalAlpha = 1 - u / 0.7
      c.strokeStyle = pigment(b.id, 82)
      c.lineWidth = 2
      c.beginPath()
      c.arc(x, y, s * (1 + u * 2), 0, tau)
      c.stroke()
      c.globalAlpha = 1
    }
    cell(c, b, x, y, s, t)
    const k = ['claw', 'armor', 'regen'].findIndex((key) => b[key] > t)
    if (k >= 0) badge(x + s * 0.7, y + s * 0.7, k)
  }
  c.textAlign = 'center'
  for (const e of r.effects) {
    const u = (t - e.start) / 0.68
    c.globalAlpha = 1 - u
    if (e.to) {
      const b = r.balls[e.id]
      cell(c, b, X(e.x + (e.to.x - e.x) * u), Y(e.y + (e.to.y - e.y) * u), size(b) * (1 - u), t)
    } else {
      c.font = '900 15px sans-serif'
      c.fillStyle = e.kind === 'food' ? '#d8ff80' : '#ffab98'
      c.fillText((e.kind === 'food' ? '+' : '−') + e.value, X(e.x) + 13, Y(e.y) - 16 - u * 38)
    }
    c.globalAlpha = 1
  }
  const placed = []
  const compact = w < 540 || live.length > 12
  c.font = 'bold ' + (compact ? 11 : 14) + 'px sans-serif'
  for (const b of live.sort((a, b) => a.y - b.y)) {
    const x = X(b.x),
      y = Y(b.y),
      s = size(b),
      width = Math.min(w * 0.28, Math.max(43, c.measureText(b.name).width + 14))
    let left,
      top,
      best = Infinity
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2,
        d = s + 20 + Math.floor(i / 8) * 25
      const l = Math.max(2, Math.min(w - width - 2, x - width / 2 + Math.cos(a) * (d + width * 0.35)))
      const v = Math.max(1, Math.min(h - 24, y - 12 + Math.sin(a) * d))
      let cost = i
      for (const p of placed)
        if (l < p.x + p.w + 1 && l + width + 1 > p.x && Math.abs(v - p.y) < 25) cost += 100
      for (const other of live) {
        const ox = X(other.x),
          oy = Y(other.y)
        if (
          Math.hypot(ox - Math.max(l, Math.min(l + width, ox)), oy - Math.max(v, Math.min(v + 23, oy))) <
          size(other) * 1.05
        )
          cost += 40
      }
      if (cost < best) {
        best = cost
        left = l
        top = v
      }
      if (best <= i) break
    }
    placed.push({ x: left, y: top, w: width })
    c.strokeStyle = pigment(b.id)
    c.lineWidth = 1.5
    c.beginPath()
    const line = Math.atan2(top + 11 - y, left + width / 2 - x)
    c.moveTo(x + Math.cos(line) * s, y + Math.sin(line) * s)
    c.lineTo(left + width / 2, top + 11)
    c.stroke()
    pill(c, left, top, width, 23, '#031427ed')
    c.fillStyle = 'white'
    c.fillText(b.name, left + width / 2, top + 14, width - 8)
    pill(c, left + 4, top + 17, width - 8, 3, '#334660')
    pill(c, left + 4, top + 17, ((width - 8) * b.hp) / b.max, 3, pigment(b.id))
  }
}
