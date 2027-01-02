import { color, defenses, castleX } from './engine.js'
const castleScale = castleX / 350
const castleBase = (h) => h * 0.904 + 22
const hound = new Image()
const barking = new Image()
hound.src = new URL('./hound.png', import.meta.url).href
barking.src = new URL('./hound-bark.png', import.meta.url).href
const queen = new Image()
queen.src = new URL('./queen.webp', import.meta.url).href
const valley = new Image()
valley.src = new URL('./valley.webp', import.meta.url).href
const ink = '#201e32',
  gold = '#ffd063',
  red = '#b62e40',
  tau = 2 * Math.PI
const clamp = (t) => Math.max(0, Math.min(1, t))
function painter(c) {
  const rect = (x, y, w, h, fill) => {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  const stroke = (points, fill, width = 3) => {
    c.strokeStyle = fill
    c.lineWidth = width
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.stroke()
  }
  const poly = (points, fill, width = 2) => {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.closePath()
    c.fillStyle = fill
    c.fill()
    if (width) {
      c.strokeStyle = ink
      c.lineWidth = width
      c.stroke()
    }
  }
  const oval = (x, y, w, h, fill, width = 0) => {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, tau)
    c.fillStyle = fill
    c.fill()
    if (width) {
      c.lineWidth = width
      c.strokeStyle = ink
      c.stroke()
    }
  }
  const stone = (x, y, width, height, base) => {
    rect(x - 3, y - 3, width + 6, height + 6, ink)
    for (let row = 0; row < height; row += 23) {
      for (let col = row % 2 ? -23 : 0; col < width; col += 47) {
        const l = Math.max(0, col),
          len = Math.min(width, col + 46) - l,
          h = Math.min(22, height - row)
        rect(x + l, y + row, len, h, base)
        rect(x + l, y + row, len, 3, '#fff6d653')
        if (Math.sin(col + row * 71) > 0.3) rect(x + l, y + row, len, h, '#33253524')
        rect(x + l, y + row + h - 4, len, 4, '#1c17362e')
      }
    }
    rect(x, y, width * 0.18, height, '#16163342')
    rect(x + width - 7, y, 7, height, '#fff5b42e')
  }
  function parapet(x, y, w) {
    stone(x - 6, y, w + 12, 27, '#aaa5a2')
    for (let i = 0; i < w - 10; i += 35) {
      rect(x + i - 3, y - 23, 26, 23, ink)
      rect(x + i, y - 20, 20, 20, '#b3afad')
      rect(x + i, y - 20, 20, 4, '#ffe5ba')
    }
    rect(x - 8, y + 24, w + 16, 6, '#362a42')
  }
  function flag(x, y, t, col = red) {
    stroke([x, y, x, y - 91], ink, 5)
    oval(x, y - 92, 5, 5, gold, 2)
    const p = 6 * Math.sin(t * 5 + x)
    poly(
      [
        x,
        y - 85,
        x - 42,
        y - 82 + p,
        x - 76,
        y - 88 + p,
        x - 61,
        y - 64 + p,
        x - 76,
        y - 46 + p,
        x - 28,
        y - 44 + p,
        x,
        y - 48,
      ],
      col,
    )
    poly([x - 21, y - 77, x - 13, y - 66, x - 21, y - 55, x - 30, y - 66], gold, 1)
  }
  function castle(w, h, floor, barkAge) {
    const t = w.t,
      base = castleBase(h)
    const top = Math.max(130, h * 0.28),
      terrace = h * 0.51
    const size = Math.min(175, terrace - top + 72)
    stone(-14, top, 116, base - top, '#786d80')
    poly([-22, top, 41, top - 116, 109, top], '#74304b', 4)
    poly([41, top - 116, 65, top, 109, top], '#ac4952')
    rect(-15, top, 125, 9, gold)
    flag(42, top - 112, t)
    stone(138, top + 42, 75, base - top - 42, '#8e8491')
    parapet(138, top + 42, 75)
    flag(184, top + 22, t)
    for (let i = 0; i < 3; i++) {
      rect(152 + i * 19, top + 94, 8, 31, ink)
      rect(154 + i * 19, top + 96, 3, 22, '#ffb642')
    }
    // Throne terrace
    stone(-9, terrace, 240, base - terrace, '#9892a2')
    if (queen.naturalWidth)
      c.drawImage(queen, -3, terrace - size + 9, (size * queen.naturalWidth) / queen.naturalHeight, size)
    const barkingNow = barkAge < 0.34
    const dog = barkingNow ? barking : hound
    const lift = barkingNow ? 8 * Math.sin(Math.PI * barkAge / 0.34) : 0
    const height = 114 + lift + 2 * Math.sin(t * 3)
    if (dog.naturalWidth) c.drawImage(dog, 94, terrace - height + 2, 94, height)
    if (barkingNow) {
      for (const angle of [-0.95, -0.5, -0.05]) {
        const x = Math.cos(angle), y = Math.sin(angle)
        const d = 14 + barkAge * 60
        stroke([173 + d*x, terrace - 91 + d*y, 173 + (d+lift)*x, terrace - 91 + (d+lift)*y], gold, 4)
      }
    }
    parapet(0, terrace, 229)
    for (const x of [30, 110]) {
      poly([x, terrace + 34, x + 43, terrace + 34, x + 43, base - 60, x + 21, base - 33, x, base - 60], red)
      stroke(
        [x + 5, terrace + 37, x + 5, base - 61, x + 21, base - 42, x + 38, base - 61, x + 38, terrace + 37],
        gold,
        2,
      )
      poly([x + 21, terrace + 56, x + 31, terrace + 76, x + 21, terrace + 96, x + 10, terrace + 76], gold)
    }
    const y = floor(0) - 86
    const fallen = w.elapsed == null ? 0 : clamp((t - w.elapsed) / 0.7)
    stone(235, y, 114, base - y, '#777587')
    parapet(235, y, 114)
    const gateY = y + 83
    oval(291, gateY, 49, 49, ink)
    rect(242, gateY, 98, base - gateY, ink)
    c.save()
    c.beginPath()
    c.rect(245, gateY - 46, 92, base - gateY + 46)
    c.clip()
    c.translate(0, fallen * (base - gateY + 56))
    for (let i = 0; i < 8; i++) {
      const x = 246 + 11.5 * i,
        dy = Math.sqrt(43 ** 2 - (i - 3.5) ** 2 * 121)
      rect(x, gateY - dy, 10, base - gateY + dy, i % 2 ? '#8f4b39' : '#aa6441')
    }
    for (let i = 0; i < 3; i++) {
      const py = gateY + (i * (base - gateY - 22)) / 2
      rect(244, py, 94, 12, '#342b36')
      for (let j = 0; j < 5; j++) oval(251 + j * 19, py + 5, 2.7, 2.7, gold)
    }
    if (w.damage > w.total * 0.32)
      stroke([264, gateY + 10, 282, gateY + 43, 276, gateY + 59, 303, gateY + 90], ink, 5)
    if (w.damage > w.total * 0.6)
      stroke([335, base - 87, 300, base - 91, 288, base - 72, 261, base - 48], ink, 6)
    c.restore()
    if (fallen)
      for (let j = 0; j < 12; j++) {
        const x = 248 + j * 10
        poly(
          [x, base, x + 6, base - 8 - ((j * 7) % 17), x + 21, base - 9, x + 19, base + 6],
          j % 2 ? '#786172' : '#b17f52',
        )
      }
    if (w.damage > w.total * 0.4)
      for (let i = 0; i < Math.ceil(5 * (w.damage / w.total - 0.4) / 0.6); i++) {
        const x = 20 + i * 43,
          yy = terrace + 12
        for (let j = 0; j < 6; j++) {
          const p = (j / 6 + t * 0.47) % 1
          oval(x - 33 * p, yy - p * 136, 11 + p * 18, 16 + p * 18, 'rgba(49,33,49,' + 0.45 * (1 - p) + ')')
        }
        for (let k = 0; k < 2; k++)
          poly(
            [
              x - 16 + k * 7,
              yy,
              x - 6,
              yy - 14,
              x - 9,
              yy - 43 + 12 * Math.sin(t * 13 + i) + k * 18,
              x + 15 - k * 7,
              yy - 18,
              x + 13 - k * 7,
              yy,
            ],
            k ? gold : '#f15a28',
            0,
          )
      }
  }
  function gunBase(origin, row, h, lane, size) {
    return origin ? [origin - 24, lane(row) - 68 * size] : [
      203 * castleScale,
      castleBase(h) * (1 - castleScale) + (h * 0.51 - 34) * castleScale,
    ]
  }
  function cannon(g, x, y, angle, t, size) {
    const age = t - g.fire
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    c.save()
    c.rotate(angle)
    c.translate(-12 * Math.max(0, 1 - age * 4), 0)
    poly([-16, -14, 54, -10, 54, 10, -16, 14, -24, 0], '#332f40', 4)
    rect(-11, -9, 64, 5, '#97949c')
    rect(-14, -14, 8, 28, '#ce9248')
    rect(44, -13, 15, 26, ink)
    rect(46, -11, 6, 22, '#eeaa50')
    if (age < 0.17) poly([55, -10, 84, -20, 80, -7, 112, 0, 75, 7, 82, 17, 55, 9], '#fff4a8', 0)
    c.restore()
    oval(0, 14, 18, 18, '#8f4931', 4)
    for (let k = 0; k < 3; k++)
      stroke(
        [15 * Math.cos(k), 14 + 15 * Math.sin(k), -15 * Math.cos(k), 14 - 15 * Math.sin(k)],
        ink,
        3,
      )
    oval(0, 14, 5, 5, gold)
    c.restore()
  }
  function fortifications(b, y, size, t) {
    for (const [i, d] of defenses.entries()) {
      if (i > b.stage || d.x - b.scroll > 1050) continue
      c.save()
      c.translate(d.x - 24, y)
      c.scale(1, size)
      if (i < b.stage) {
        for (let k = 0; k < 5; k++) oval(-21 + k * 10, -2, 8, 3 + (k * 7) % 6, '#736677', 1)
      } else {
        const h = 55
        stone(-24, -h, 48, h, '#a097a0')
        rect(-29, -h - 3, 58, 9, ink)
        rect(-27, -h - 2, 54, 5, gold)
        for (const x of [-24, -5, 14]) rect(x, -h - 10, 10, 8, '#d6c6b7')
        poly([-10,-47,10,-47,10,-17,0,-9,-10,-17], red)
        c.font = 'bold 17px sans-serif'
        c.textAlign = 'center'
        c.fillStyle = '#ffea98'
        c.fillText(String(i + 1), 0, -23)
        if (i === b.stage) {
          const top = -95
          rect(-26, top, 52, 8, ink)
          rect(-24, top + 2, 48 * b.hp / d.hp, 4, '#ffd26b')
        }
      }
      c.restore()
      if (i >= b.stage)
        cannon(i === b.stage ? b.gun : { fire: -10 }, d.x - 24, y - 68 * size, -0.23, t, 0.51 * size)
    }
  }
  function soldier(u, w, floor, scale, b) {
    const t = w.t,
      chief = u.kind === 'general',
      bow = u.kind === 'bow',
      dye = color(b.id)
    const walking = u.moving && !w.elapsed,
      phase = walking ? Math.sin(u.walk) : 0
    const strike = Math.max(0, Math.sin(Math.PI * clamp((t - u.attack) / 0.46)))
    const dead = u.fell == null ? 0 : clamp((t - u.fell) / 0.58)
    if (dead >= 1) return
    const x = u.x + (t - u.hit < 0.14 ? 9 : 0),
      y = floor(u.row)
    c.save()
    c.translate(x, y)
    c.scale(scale * (chief ? 1.12 : 1), scale * (chief ? 1.12 : 1))
    oval(0, 0, 25, 5, '#4e30256b')
    c.globalAlpha = 1 - dead
    if (dead) {
      c.translate(49 * dead, -Math.sin(dead * Math.PI) * 42)
      c.rotate(dead * 1.52)
    }
    if (b.boost) oval(0, -29, 26, 38, '#ffda4b46')
    const bob = 2 * Math.abs(phase) + Math.sin(t * 5 + u.phase) * 1.1
    const hip = -24 + bob,
      shoulder = -44 + bob
    for (const sign of [-1, 1]) {
      const foot = sign * (10 + phase * 12),
        lift = walking ? Math.min(0, Math.cos(u.walk) * sign * 10) : 0
      stroke([0, hip, foot * 0.55 - 4, -12 + lift * 0.6, foot, lift, foot - 5, lift], ink, 7)
    }
    c.translate(-strike * 7, 0)
    if (chief) poly([5, shoulder, 21, shoulder + 6, 42, hip + 11 + phase * 3, 14, hip + 8], dye, 3)
    stroke([0, hip, -3, shoulder], ink, 13)
    poly([-12, shoulder, 9, shoulder, 6, hip, -8, hip], dye, 3)
    rect(-9, hip - 7, 17, 5, chief || u.elite ? gold : ink)
    stroke([5, shoulder, 15 + phase * 6, shoulder + 10, 6, hip], ink, 5)
    const head = shoulder - 13
    oval(-4, head, 13, 13, t - u.hit < 0.12 ? '#fff' : ink, 2)
    rect(-15, head - 1, 5, 3, '#fff')
    if (!bow) {
      poly(
        [-19, head - 4, -15, head - 14, -2, head - 18, 8, head - 12, 11, head + 3, 4, head + 7, 2, head - 4],
        chief || u.elite ? gold : '#bec1cb',
      )
      rect(-19, head - 7, 26, 4, dye)
      if (chief) {
        poly([-6, head - 16, -9, head - 23, 6, head - 31, 22, head - 27, 28, head - 17, 12, head - 21], dye)
        stroke([9, hip + 7, 20, head - 34], ink, 3)
        poly([20, head - 34, 53, head - 31 + phase * 4, 42, head - 20, 53, head - 11, 18, head - 13], dye)
      }
    } else poly([-17, head - 7, -11, head - 16, 9, head - 14, 18, head + 9, 4, head + 13, 5, head - 4], dye)
    const arm = shoulder + 10
    stroke([-5, shoulder, -14, arm, -22, arm - strike * 4], ink, 6)
    c.save()
    c.translate(-21, arm - strike * 4)
    if (bow) {
      c.beginPath()
      c.arc(0, 0, 23, 2, 4.28)
      c.strokeStyle = '#532e27'
      c.lineWidth = 4
      c.stroke()
      stroke([-10, -21, 6 - 12 * strike, 0, -10, 21], '#faf2cf', 1.5)
    } else if (u.kind === 'guard') {
      stroke([0, 0, -23 - strike * 12, -20 + strike * 20], '#e8ebfa', 5)
      oval(0, 2, 13, 18, dye, 3)
      oval(-3, 2, 6, 8, gold, 2)
    } else if (u.long) {
      const reach = scale > 1.3 ? 87 : 116
      stroke([13, 5, -reach - strike * 14, -8], '#4c2929', 4)
      poly(
        [-reach - strike * 14 - 12, -10, -reach - strike * 14 + 4, -13, -reach - strike * 14 + 2, -3],
        '#e5e0dc',
      )
    } else {
      c.rotate(-strike * 1.42 + 0.18 * phase)
      if (chief) poly([-3, 7, -6, -37, -1, -49, 5, -37, 3, 7], '#fff9ca')
      else {
        stroke([0, 7, 0, -35], '#4d332d', 5)
        poly([1, -31, -14, -39, -18, -19, 1, -24], '#dbd7dc')
      }
      rect(-10, -5, 20, 4, gold)
    }
    c.restore()
    if (chief || u.elite || u.hp < u.max) {
      const yy = chief ? head - 44 : head - 27
      rect(-19, yy, 38, 6, ink)
      rect(-18, yy + 1, (36 * u.hp) / u.max, 4, chief || u.elite ? gold : '#82f092')
      if (u.elite) {
        c.translate(-20, yy + 3)
        poly([0,-13,4,-5,13,-4,6,3,8,12,0,8,-8,12,-6,3,-13,-4,-4,-5], gold, 2)
      }
    }
    c.restore()
  }
  return { oval, stroke, castle, cannon, gunBase, fortifications, soldier }
}
export function render(canvas, r, barkAge = Infinity) {
  const c = canvas.getContext('2d')
  const width = canvas.clientWidth,
    height = canvas.clientHeight
  if (!width || !height) return
  const dpr = Math.min(devicePixelRatio * (canvas.currentCSSZoom || 1), 2, Math.sqrt(3100000 / (width * height)))
  const W = Math.round(width * dpr),
    H = Math.round(height * dpr)
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  const h = Math.max(560, (1200 * H) / W)
  c.setTransform(W / 1200, 0, 0, H / h, 0, 0)
  c.lineCap = c.lineJoin = 'round'
  const { castle, oval, stroke, cannon, gunBase, fortifications, soldier } = painter(c)
  const w = r.wave,
    t = w.t
  const floor = (i) => h * (0.69 + i * 0.107)
  const count = r.balls.length
  const capacity = h > 1100 ? 6 : 4
  const pages = Math.ceil(count / capacity)
  const size = Math.ceil(count / pages)
  const start = (Math.floor((w.elapsed ?? t) / 6) % pages) * size
  const rows = r.balls.slice(start, start + size)
  const gap = (h * 0.46) / Math.max(3, rows.length)
  const lane = (id) =>
    h * 0.94 - gap * (rows.length - 1 - (id - start)) - (3 - Math.min(3, rows.length)) * gap * 0.5
  const scale = Math.min(1.12, gap / 118)
  const visible = (id) => id >= start && id < start + rows.length
  if (valley.naturalWidth) {
    const view = Math.min(valley.naturalWidth * 0.9, (valley.naturalHeight * 1200) / h)
    const remaining = r.balls.reduce((sum, b) => sum + b.scroll, 0) / count
    const pan = Math.min(valley.naturalWidth - view, view * 0.1)
    c.drawImage(valley, valley.naturalWidth - view - pan * (1 - remaining / (defenses[0].x - castleX)),
      0, view, valley.naturalHeight, 0, 0, 1200, h)
  } else {
    c.fillStyle = '#ffba80'
    c.fillRect(0, 0, 1200, h)
  }
  for (let j = 0; j < 20; j++) {
    const x = ((j * 237 + 53 * t) % 1260) - 10
    const y = h * (0.45 + 0.2 * Math.sin(j)) + 14 * Math.sin(t * 2 + j)
    stroke([x, y, x + 6, y - 3], '#ffe497bf', 3)
  }
  c.save()
  const collapse = w.elapsed != null ? clamp((t - w.elapsed) / 0.88) : 0
  if (collapse) {
    c.beginPath()
    c.rect(-20, 0, 500, h * 0.94)
    c.clip()
    c.translate(9 * Math.sin(52 * t) * (1 - collapse), h * 0.88 * collapse ** 2)
  }
  c.save()
  c.translate(0, castleBase(h) * (1 - castleScale))
  c.scale(castleScale, castleScale)
  castle(w, h, floor, barkAge)
  c.restore()
  const g = w.queen
  const [gx, gy] = gunBase(null, g.row, h, lane, scale)
  const angle = visible(g.row) ? Math.atan2(lane(g.row) - gy - 320, g.target - r.balls[g.row].scroll - gx) : -0.34
  cannon(g, gx, gy, angle, t, castleScale)
  c.restore()
  if (collapse)
    for (let j = 0; j < 56; j++) {
      const x = (j * 127) % castleX,
        y = h * 0.935 - (j % 5) * 7 * collapse
      oval(x, y, 18 * collapse, 12 * collapse, j % 2 ? '#766479' : '#b89c9a', 2)
      if (collapse < 1) oval(x, y - 100 * collapse, 40 * collapse, 55 * collapse, '#d7ad9250')
    }
  for (const b of rows) {
    const y = lane(b.id),
      dye = color(b.id)
    c.save()
    c.beginPath()
    c.rect(castleX, 0, 980 - castleX, h)
    c.clip()
    c.translate(-b.scroll, 0)
    const left = castleX + b.scroll
    stroke([left, y + 4, left + 680, y + 4], dye, 2)
    for (let x = left - left % 75; x < left + 680; x += 75) {
      stroke([x, y + 4, x + 23, y + 4], '#fff0bd', 3)
      stroke([x + 30, y - 5, x + 42, y - 5], '#61392b88', 3)
      stroke([x + 58, y - 10, x + 63, y - 10], '#ffe18c', 2)
    }
    fortifications(b, y, scale, t)
    const units = b.units.slice().sort((a, b) => b.x - a.x)
    for (const u of units) soldier(u, w, lane, scale, b)
    c.restore()
  }
  for (const s of w.shots) {
    if (!visible(s.row)) continue
    const p = clamp((t - s.start) / (s.end - s.start))
    const scroll = r.balls[s.row].scroll
    const [x0, y0] = s.arrow
      ? [s.from - scroll, lane(s.row) - 35 * scale]
      : gunBase(s.origin && s.origin - scroll, s.row, h, lane, scale)
    const y1 = lane(s.row) - scale * (s.arrow ? 41 : 10)
    const pos = (q) => [x0 + (s.x - scroll - x0) * q, y0 + (y1 - y0) * q - 4 * q * (1 - q) * (s.arrow ? 100 : 80)]
    const [x, y] = pos(p)
    if (s.arrow) {
      stroke([...pos(p - 0.07), x, y], ink, 3)
      oval(x, y, 4, 2, '#efeee7', 1)
    } else {
      for (let j = 1; j <= 7; j++) oval(...pos(Math.max(0, p - j * 0.018)), 12 - j, 12 - j, '#ffe09275')
      oval(x, y, 11, 11, ink, 2)
      oval(x - 3, y - 4, 4, 3, '#9992a4')
    }
  }
  for (const e of w.effects) {
    if (e.row !== -1 && !visible(e.row)) continue
    const age = t - e.t,
      blast = e.kind === 'blast'
    c.save()
    c.translate(
      e.x - (e.row === -1 ? 0 : r.balls[e.row].scroll),
      (e.row === -1 ? floor(Math.round((e.x - 60) / 77)) : lane(e.row)) - (blast ? 10 : 43) * scale,
    )
    c.scale(scale, scale)
    c.globalAlpha = clamp(1 - age * 1.25)
    for (let j = 0; j < (blast ? 13 : 5); j++) {
      const angle = j * 2.4,
        speed = blast ? 100 + j * 15 : 80 + j * 11
      const x = age * speed * Math.cos(angle),
        y = age * age * 230 - age * speed * (0.85 + Math.sin(angle))
      if (blast && j % 2) oval(x * 0.6, y * 0.52 - age * 60, 14 + age * 29, 12 + age * 30, '#524557a3')
      else stroke([x, y, x + 8, y - 7], j % 2 ? gold : '#5a3440', blast ? 7 : 4)
    }
    if (age < 0.24) {
      const radius = (blast ? 66 : 16) * (1 - age / 0.24)
      oval(0, -10, radius, radius, '#ff7b26')
      oval(0, -10, radius * 0.68, radius * 0.68, '#fff5b4')
    }
    c.restore()
  }

  // Keep the formation in place while ranks change. Bars compare damage to the leader.
  for (const b of rows) {
    const y = lane(b.id),
      dye = color(b.id),
      k = Math.min(0.82, gap / 72)
    c.save()
    c.translate(1184, y - 5)
    c.scale(k, k)
    c.fillStyle = '#21192cef'
    c.beginPath()
    c.roundRect(-244, -59, 244, 59, 12)
    c.fill()
    c.strokeStyle = b.boost ? '#ffcd56' : dye
    c.lineWidth = b.boost ? 4 : 2
    c.stroke()
    c.fillStyle = '#514354'
    c.fillRect(-228, -13, 212, 5)
    c.fillStyle = dye
    c.fillRect(-228, -13, (212 * b.damage) / Math.max(1, r.ranking[0].damage), 5)
    c.font = 'bold 24px sans-serif'
    c.fillText(w.damage ? String(b.rank) : '–', -232, -25, 30)
    c.fillStyle = '#fff'
    c.fillText(b.name, -196, -25, 110)
    c.textAlign = 'right'
    c.fillStyle = b.boost ? '#ffd366' : '#fff'
    c.fillText((b.boost ? '⚡' : '') + b.damage, -12, -25, 72)
    c.restore()
  }
}
