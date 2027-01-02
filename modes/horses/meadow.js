import { racehorse } from './racehorse.js'
import { distance } from './gallop.js'
const colors = [
  '#9943ff',
  '#00d5ff',
  '#ff2980',
  '#ffab15',
  '#32ef99',
  '#ff4329',
  '#426aff',
  '#d6ff28',
  '#ff89de',
  '#eeeaff',
  '#00a296',
  '#be7640',
]

export function colorFor(id) {
  return colors[id] ?? `hsl(${(id * 137.508) % 360}, 90%, 62%)`
}

const atlas = new Image()
atlas.src = new URL('./vista.webp', import.meta.url).href
const friends = new Image()
friends.src = new URL('./friends.webp', import.meta.url).href
// Source rectangles in the original 1254px illustration, one pair per landscape.
const scenes = [
  [0, 0, 610, 570],
  [618, 96, 636, 451],
  [10, 595, 602, 659],
  [665, 585, 581, 669],
]
const names = ['Сосновый бор', 'Пшеничные поля', 'Лазурное озеро', 'Пастбища прерий']
const progress = (r) => Math.max(...r.balls.map((b) => b.s)) / distance
export const region = (r) => names[Math.min(3, Math.floor(progress(r) * 4))]
const ink = '#442440'
const coats = ['#fff5ee', '#ffbd88', '#beb2fc', '#ffb8d5', '#9ce8dd', '#ffe499', '#b57f62', '#dcedff']
const hair = ['#e4d7fa', '#813950', '#554294', '#ed5487', '#158782', '#df7443', '#563452', '#5689cd']
function ellipse(c, x, y, w, h, fill, edge = ink, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
  if (edge) {
    c.strokeStyle = edge
    c.stroke()
  }
}
function shape(c, d, fill, edge = ink) {
  const path = new Path2D(d)
  c.fillStyle = fill
  c.fill(path)
  if (edge) {
    c.strokeStyle = edge
    c.stroke(path)
  }
}
function pony(c, id, t, running = true) {
  const coat = coats[id % 8],
    mane = id < 8 ? hair[id] : 'hsl(' + ((id * 137.508) % 360) + ' 68% 60%)'
  const scarf = colorFor(id)
  const wave = running ? Math.sin(t) : 0
  c.save()
  c.lineWidth = 1.8
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.translate(0, -2.5 * wave)
  // Two articulated leg segments per limb, with a delayed trailing pair.
  function leg(front, far) {
    const phase = t + (front ? 0 : 3.3) + (far ? 0.98 : 0)
    c.save()
    c.translate((front ? 14 : -15) + (far ? 4 : 0), -20)
    const reach = running ? Math.sin(phase) : 0
    c.rotate(reach * 0.94 + (front ? -0.22 : 0.2))
    const color = far ? '#af879e' : coat
    ellipse(c, 0, 4, 5.5, 8, color)
    c.translate(0, 8)
    c.rotate((front ? -1 : 1) * (running ? 0.56 + 0.53 * Math.cos(phase) : 0.14))
    shape(c, 'M-4 -3 Q-6 2 -4 10 L5 10 4 -3', color)
    ellipse(c, 1, 10, 5.4, 3.8, '#65435d')
    c.restore()
  }
  c.save()
  c.translate(-21, -29)
  c.rotate(0.18 * wave)
  shape(c, 'M2 3 Q-3 -13 -18 -6 Q-30 2 -40 -5 Q-39 6 -29 8 L-34 11 Q-19 18 -11 8 Q-6 1 1 8Z', mane)
  shape(c, 'M-5 -3 Q-19 -5 -25 4 Q-14 -1 -5 -3', '#ffffff82', null)
  c.restore()
  leg(false, true)
  leg(true, true)
  ellipse(c, -2, -26, 26, 16.5, coat)
  ellipse(c, -6, -17, 16, 5, '#91416530', null)
  leg(false, false)
  leg(true, false)
  ellipse(c, -13, -30, 6, 6, scarf)
  c.fillStyle = 'white'
  c.font = 'bold 8px sans-serif'
  c.textAlign = 'center'
  c.fillText(String(id + 1), -13, -27)
  c.translate(16, -40)
  c.rotate(0.065 * wave)
  shape(c, 'M-2 2 Q-15 2 -26 0 L-32 6 -22 5 -25 10 Q-11 11 4 9Z', scarf)
  shape(c, 'M-10 7 Q2 18 17 10 L18 3 -8 -2Z', scarf)
  ellipse(c, 10, 10, 3.4, 3.4, '#ffdb64')
  shape(c, 'M-9 -5 Q-25 -5 -30 4 L-28 -7 -35 -6 Q-28 -22 -12 -23Z', mane)
  shape(c, 'M0 -19 Q-3 -41 -13 -36 Q-19 -32 -11 -17Z', coat)
  ellipse(c, -9, -28, 2.4, 5, '#f29aae', null, -0.36)
  shape(c, 'M12 -18 Q10 -35 19 -34 Q24 -30 19 -18Z', coat)
  ellipse(c, 5, -8, 21, 19, coat)
  ellipse(c, 18, 0, 14.4, 10.8, '#ffcabf')
  ellipse(c, 26, -2, 2, 2.4, '#864859', null)
  ellipse(c, 14, -1, 1.8, 2.2, '#864859', null)
  shape(c, 'M11 4 Q15 9 21 5 Q16 12 11 4', ink, null)
  ellipse(c, -2, -2, 4, 2, '#fb97a5', null)
  ellipse(c, 3, -10, 5, 7, '#2b1939')
  ellipse(c, 3, -7, 3, 2.6, scarf, null)
  ellipse(c, 4, -13, 2.3, 2.4, 'white', null)
  ellipse(c, 1, -9, 1, 1, 'white', null)
  ellipse(c, 21, -11, 2.3, 4, ink, null)
  ellipse(c, 22, -13, 1, 1, 'white', null)
  const fringe = [
    'M-17 -5 Q-25 -25 -5 -29 Q12 -35 22 -21 Q12 -20 9 -15 L8 -22 Q0 -15 -9 -15 L-5 -20Z',
    'M-15 -6 Q-25 -23 -9 -29 Q-17 -37 2 -30 Q20 -30 20 -19 Q7 -13 1 -21 Q-10 -25 -15 -6Z',
    'M-16 -5 Q-24 -21 -16 -26 L-23 -29 Q-8 -36 2 -28 L0 -35 Q16 -31 21 -20 L10 -17 6 -22 -9 -14 -6 -21Z',
  ]
  shape(c, fringe[id % 3], mane)
  ellipse(c, -6, -25, 7, 2, '#ffffff82', null, -0.3)
  if (id % 4 === 1) {
    ellipse(c, 3, -10, 8, 8, '#ffffff15')
    ellipse(c, 21, -11, 5, 6, '#ffffff15')
    shape(c, 'M11 -11 L16 -12', ink)
  }
  if (id % 4 === 2)
    shape(c, 'M-14 -18 L-11 -24 -8 -18 -2 -17 -7 -13 -6 -8 -12 -11 -17 -8 -16 -14 -21 -17Z', '#ffdf4c')
  if (id % 4 === 3) {
    ellipse(c, -15, -19, 6, 4, scarf)
    ellipse(c, -7, -19, 5, 4, scarf)
    ellipse(c, -11, -19, 2.5, 3, '#fff')
  }
  c.restore()
}

const portraits = new Map()
export function avatar(id) {
  if (!portraits.has(id)) {
    const a = document.createElement('canvas')
    a.width = 126
    a.height = 108
    const c = a.getContext('2d')
    c.translate(46, 125)
    c.scale(1.48, 1.48)
    pony(c, id, 0, false)
    portraits.set(id, a.toDataURL())
  }
  const img = new Image()
  img.src = portraits.get(id)
  img.className = 'avatar'
  img.alt = ''
  return img
}
function pill(c, x, y, w, h, color) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, h / 2)
  c.fill()
}
function vignette(c, left, w, h, p) {
  if (!friends.naturalWidth) return
  const i = Math.min(3, Math.floor(p * 4))
  const u = Math.min(1, p * 4 - i)
  const [sx, sy, sw, sh] = scenes[i]
  const k = friends.naturalWidth / 1254
  const area = w - left
  const height = Math.min(Math.max(0, h - 70), h * 0.74, (area * 0.48 * sh) / sw)
  if (!height) return
  const width = (height * sw) / sh
  const drift = i === 0 ? u : 1 - u
  const x = left + (area - width) * (0.18 + 0.64 * drift)
  const bottom = h - 21
  c.save()
  c.globalAlpha = Math.min(1, u * 9, i === 3 ? 1 : (1 - u) * 7)
  if (i === 2) {
    // A grassy lakeshore behind the rails.
    const bank = c.createLinearGradient(0, bottom - 12, 0, h)
    bank.addColorStop(0, '#c7e961')
    bank.addColorStop(1, '#478d30')
    c.fillStyle = bank
    c.fillRect(0, bottom - 6, w, 27)
    for (let j = 0; j < w + 20; j += 13) {
      const offset = 4 * Math.sin(j * 0.057)
      ellipse(c, j, bottom - 5, 16, 6 + offset, bank, null)
      ellipse(c, j + 2, bottom, 1.3, 4 + offset * 0.6, '#709a32', null, 0.57)
      if (j % 5 === 0) ellipse(c, j, bottom - 7, 2, 2, '#fff2a1', null)
    }
  }
  ellipse(c, x + width / 2, bottom - 1, width * 0.46, height * 0.045, '#39291559', null)
  c.drawImage(friends, sx * k, sy * k, sw * k, sh * k, x, bottom - height, width, height)
  c.restore()
}
function landscape(c, w, h, p) {
  c.fillStyle = '#73cde1'
  c.fillRect(0, 0, w, h)
  if (!atlas.naturalWidth) return
  const row = atlas.naturalHeight / 4
  const width = Math.max(w * 1.35, h * 4)
  for (let i = 0; i < 4; i++) {
    const alpha = Math.min(1, Math.max(0, (p - i / 4 + 0.035) / 0.035))
    if (!alpha) continue
    c.globalAlpha = alpha
    c.drawImage(
      atlas,
      0,
      i * row + 4,
      atlas.naturalWidth,
      row - 8,
      -(width - w) * Math.min(1, Math.max(0, (p - i / 4 + 0.035) * 3.5)),
      0,
      width,
      h,
    )
  }
  c.globalAlpha = 1
}
function carrot(c, x, y, size, time) {
  c.save()
  c.translate(x, y + Math.sin(time * 6) * 3)
  c.scale(size, size)
  c.rotate(0.55)
  c.lineWidth = 1.6
  c.shadowColor = '#fff59a'
  c.shadowBlur = 12
  ellipse(c, 0, 0, 17, 17, '#fff7b1bc', '#fff')
  c.shadowBlur = 0
  for (const a of [-0.7, 0, 0.7]) ellipse(c, 7 * Math.sin(a), -12, 3, 7, '#86dd46', '#225d38', a)
  shape(c, 'M-9 -4 Q-9 -11 0 -10 Q10 -10 9 -4 Q6 8 1 15 Q-2 17 -9 -4Z', '#ff8427', '#913613')
  shape(c, 'M-7 -3 L-1 -3 M7 1 L2 1 M-3 6 L0 6', '#ffce57', '#a94716')
  ellipse(c, -4, -7, 3, 1.3, '#fff3b7', null)
  c.restore()
}
export function meadow(canvas, race) {
  const c = canvas.getContext('2d')
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const dpr = Math.min(2, devicePixelRatio * (canvas.currentCSSZoom || 1), Math.sqrt(3200000 / (w * h)))
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  const { balls, time, shots } = race
  const mobile = w <= 780
  const bottom = mobile ? h * (race.balls.some((b) => b.manual) ? 0.65 : 0.725) : h - 14
  const top = Math.min(bottom * 0.43, Math.max(142, bottom * (balls.length > 7 ? 0.235 : 0.33)))
  const lane = (bottom - top) / balls.length
  const p = progress(race),
    lead = p * distance
  const docked = !mobile && canvas.clientHeight < innerHeight - 60
  const left = mobile || docked ? 0 : 248
  const area = w - left
  const divider = Math.min(1, lane / 140)
  const sideways = lane < 100
  const font = Math.min(16, Math.max(10, lane * 0.145))
  const caption = sideways ? 0 : font + 7
  const scale = Math.min(docked ? 2.45 : 1.6, (lane - 18 * divider - caption) / 82, area / 375)
  const min = Math.min(...balls.map((b) => b.s))
  const zoom = (area * 0.55) / Math.max(28, lead - min)
  const head = left + area * (0.39 + 0.34 * Math.min(1, lead / 34))
  const trackX = (meters) => head + (meters - lead) * zoom
  const point = (b) => [trackX(b.s), top + (b.id + 0.5) * lane + (scale * 78 + caption) / 2]
  // Anchor the repeated track details to the same metres as the runners and flags.
  const firstX = (span) => trackX(0) - Math.ceil(trackX(0) / span) * span
  const markSpan = 2 * zoom
  const ropeSpan = 5 * zoom
  const railSpan = 2.5 * zoom
  landscape(c, w, top, p)
  vignette(c, left, w, top, p)
  const rect = (x, y, a, b, color) => {
    c.fillStyle = color
    c.fillRect(x, y, a, b)
  }
  rect(0, top, w, h - top, '#83ba48')
  rect(0, top - 10, w, 10, '#7eb43e')
  for (let i = 0; i < balls.length; i++) {
    const y = top + i * lane
    rect(0, y, w, lane, i % 2 ? '#e6ad68' : '#f4c27e')
    rect(0, y, w, Math.min(3, lane * 0.08), '#a15e4880')
    for (let x = firstX(markSpan); x < w; x += markSpan) {
      rect(x, y + lane * 0.76, 12, 2, '#ac634c42')
      rect(x + markSpan * 0.38, y + lane * 0.38, 6, 2, '#fff6baa0')
      rect(x + markSpan * 0.14, y + 1, markSpan * 0.5, 1, '#ffecbd')
    }
  }
  // The ropes travel with the ground. Keep only the stripe on very narrow lanes.
  for (let i = 1; i < balls.length; i++) {
    const y = top + i * lane
    if (lane < 32) {
      rect(0, y, w, Math.min(1, lane * 0.06), '#fff4cf')
      continue
    }
    c.save()
    c.translate(firstX(ropeSpan), y)
    c.scale(1, divider)
    c.beginPath()
    c.moveTo(0, -4)
    for (let x = 0; x < w + ropeSpan; x += ropeSpan)
      c.quadraticCurveTo(x + ropeSpan / 2, 6, x + ropeSpan, -4)
    c.lineWidth = 4
    c.strokeStyle = '#915332'
    c.stroke()
    c.lineWidth = 2.5
    c.strokeStyle = '#fff5d5'
    c.stroke()
    for (let x = 0; x < w + ropeSpan; x += ropeSpan) {
      rect(x - 3, 5, 14, 3, '#83492955')
      rect(x - 3, -8, 6, 15, '#80432c')
      rect(x - 2, -8, 3, 14, '#c9854c')
      rect(x - 3, -8, 6, 2, '#fff0bd')
      rect(x - 4, -5, 8, 4, '#be4232')
    }
    c.restore()
  }
  for (const y of [top - 15, bottom + 1]) {
    rect(0, y + 3, w, 5, '#845439')
    rect(0, y + 2, w, 3, '#fff5cd')
    for (let x = firstX(railSpan); x < w; x += railSpan) {
      rect(x, y - 4, 9, 18, '#995433')
      rect(x, y - 5, 6, 16, '#fff3cb')
    }
  }
  c.save()
  c.textAlign = 'center'
  c.font = '800 13px "Manrope Variable", sans-serif'
  for (let meters = 250; meters <= distance; meters += 250) {
    const x = trackX(meters)
    if (x < -80 || x > w + 4) continue
    c.save()
    c.translate(x, top - 8)
    rect(-2, -59, 5, 59, '#613627')
    rect(-1, -59, 2, 59, '#ffedb5')
    ellipse(c, 0, -60, 3.5, 3.5, '#ffcc53', '#713b24')
    const flutter = 2 * Math.sin(time * 6)
    c.translate(2, -56)
    c.transform(1, flutter / 70, 0, 1, 0, 0)
    shape(c, 'M0 0H74L65 13L74 26H0Z', meters === distance ? '#27223d' : '#b12238', '#fff2bd')
    c.fillStyle = 'white'
    c.fillText(meters + ' м', 32, 18)
    c.restore()
  }
  c.restore()
  const finishX = trackX(distance)
  if (finishX < w + 20)
    for (let j = 0; j < 2; j++)
      for (let y = top, k = 0; y < bottom; y += 9, k++)
        rect(finishX + j * 9, y, 9, 9, (k + j) % 2 ? '#fff' : '#3e2d48')
  c.textAlign = 'center'
  for (const b of balls) {
    const [x, y] = point(b)
    const boosted = time < b.boostUntil && !b.time
    for (const item of race.carrots) {
      if (item.eaten || item.id !== b.id || item.s - b.s > 40) continue
      const nose = x + 56 * scale
      const ahead = Math.min(w - 22 - nose, (item.s - b.s) * zoom)
      carrot(c, nose + ahead, y - 46 * scale, Math.min(1.3, Math.max(0.45, scale)), time)
    }
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    ellipse(c, -4, -1, 37, 5, '#64372d55', null)
    if (!b.time && b.speed > 5)
      for (let k = 0; k < 4; k++) {
        const a = (b.stride / 10 + k * 0.25) % 1
        ellipse(c, -22 - a * 42, -4 - a * 7, 6 * (1 - a), 4 * (1 - a), '#fff2cdab', null)
      }
    if (boosted) {
      for (let i = 0; i < 5; i++) {
        const a = (time * 4 + i * 0.37) % 1
        pill(c, -85 - a * 42, -45 + i * 9, 56 + a * 20, 3, i % 2 ? '#fff9c1' : '#ff922d')
      }
      c.shadowColor = '#ffef55'
      c.shadowBlur = 16
    }
    racehorse(c, b.id, b.stride, !b.time && b.speed > 1, colorFor(b.id))
    if (b.effect) {
      c.strokeStyle = b.effect.color
      c.lineWidth = 3
      c.beginPath()
      c.ellipse(0, -29, 42, 13, Math.sin(time * 8) * 0.35, 0, Math.PI * 2)
      c.stroke()
      for (let k = 0; k < 3; k++) {
        const a = time * 6 + k * 2.094
        ellipse(c, 14 + 23 * Math.cos(a), -71 + 6 * Math.sin(a), 4, 4, b.effect.color, '#58376f')
      }
    }
    c.restore()
    if (lane < 23) continue
    c.font = '800 ' + font + 'px "Manrope Variable", sans-serif'
    const title = b.name + (boosted ? '  ×2' : b.effect && lane > 72 ? ' · ' + b.effect.name : '')
    const width = Math.min(area * 0.43, Math.max(46, c.measureText(title).width + 18))
    const labelX = Math.max(left + width / 2 + 2, Math.min(w - width / 2 - 2, x))
    const labelY = sideways ? y - lane * 0.38 : y - scale * 80
    if (sideways) c.globalAlpha = 0.89
    const labelPos =
      sideways
        ? x + scale * 60 + width < w
          ? x + scale * 60 + width / 2
          : x - scale * 78 - width / 2
        : labelX
    pill(c, labelPos - width / 2, labelY - font - 2, width, font + 7, '#26172be8')
    c.fillStyle = boosted ? '#ffdb69' : b.effect?.color || 'white'
    c.fillText(title, labelPos, labelY, width - 10)
    pill(c, labelPos - width * 0.39, labelY + 3, width * 0.78 * b.charge, 3, colorFor(b.id))
    c.globalAlpha = 1
  }
  for (const { caster, target, spell, start, end } of shots) {
    const [x, y] = point(caster),
      [tx, ty] = point(target)
    const t = (time - start) / (end - start)
    for (let i = 7; i >= 0; i--) {
      const u = Math.max(0, t - i * 0.019)
      c.globalAlpha = 1 - i / 9
      ellipse(
        c,
        x + (tx - x) * u,
        y + (ty - y) * u - 28 * scale - Math.sin(u * Math.PI) * 42,
        9 - i,
        9 - i,
        spell.color,
        i ? null : 'white',
      )
    }
    c.globalAlpha = 1
  }
  const bar = Math.min(area * 0.46, 370)
  const center = left + area * (mobile ? 0.35 : 0.45)
  pill(c, center - bar / 2, 18, bar, 33, '#211634d9')
  pill(c, center - bar / 2 + 8, 40, (bar - 16) * p, 4, '#c7ff75')
  c.font = 'bold 13px sans-serif'
  c.fillStyle = 'white'
  c.fillText(Math.floor(lead) + ' / ' + distance + ' м', center, 35)
}
