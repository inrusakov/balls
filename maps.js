import { diskOffset, outer } from './free.js'
const drops = [140, 950].map((start) => ({
  start,
  landing: start + 18,
  offset: diskOffset,
  disks: [
    { s: start, speed: 0.72, phase: 0 },
    { s: start + 9, speed: -0.8, phase: 0.85 },
  ],
}))
const disks = drops.flatMap((d) => d.disks)
const forks = [286, 718]
const forkLength = 110
const funnels = [570, 1266].map((start, i) => ({
  start,
  landing: start + 88,
  rim: 11.5,
  hole: 2.4,
  depth: 6,
  fall: 8,
  offset: 10,
  direction: i ? -1 : 1,
}))
const freeSections = [...drops, ...funnels]
const plinko = { start: 500, end: 548 }
const wheels = [77, 94].map((s, i) => ({
  s,
  height: 3.8,
  radius: 7.5,
  gap: 4.4,
  depth: 0.8,
  speed: i ? -1.15 : 1,
  phase: i ? 0.4 : 0,
}))
// Each entry is one uninterrupted challenge, regardless of the number of rows.
const stages = [
  ['Карусель', 32, 54],
  ['Бамперы', 252, 270],
  ['Челноки', 405, 431],
  ['Турбополосы', 458, 476],
  ['Пресс', 677, 699],
  ['Бамперы', 843, 861],
  ['Карусель', 1024, 1046],
  ['Пресс', 1110, 1132],
  ['Челноки', 1190, 1216],
  ['Турбополосы', 1432, 1450],
].map(([name, start, end]) => ({ name, start, end }))
const sections = [
  ...stages.map(({ start, end }) => [start - 4, end + 4]),
  [65, 106],
  [182, 235],
  ...drops.map(({ start, landing }) => [start - 8, landing]),
  ...forks.map((s) => [s, s + forkLength]),
  [plinko.start, plinko.end],
  ...funnels.map((f) => [f.start, f.landing]),
]
const smooth = (t) => t * t * (3 - 2 * t)
const clamp = (t) => Math.max(0, Math.min(1, t))
const ease = (t) => t ** 3 * (10 + t * (6 * t - 15))
// Broad sweeps span whole groups of obstacles. Turnarounds on rigid
// structures keep the entry and landing on the same lateral axis.
const sweeps = [
  [0, drops[0].start, 14],
  [drops[0].landing, forks[0] + 22, -4],
  [forks[0] + 66, funnels[0].start, 19],
  [funnels[0].landing, forks[1] + 22, 12],
  [forks[1] + 66, drops[1].start, 31],
  [drops[1].landing, 1117, 13],
  [1117, funnels[1].start, 31],
  [funnels[1].landing, 1502, 13],
]
function center(s) {
  let x = 0
  for (const [a, b, target] of sweeps) {
    if (s <= a) break
    if (s < b) return x + (target - x) * ease((s - a) / (b - a))
    x = target
  }
  return x
}

function divider(s) {
  for (const start of forks)
    if (s >= start && s <= start + forkLength) return smooth(clamp((s - start) / 8))
  return 0
}

// Integral of smoothstep across [-r, r], matching the linear path beyond it.
function ramp(x, r) {
  if (x <= -r) return 0
  if (x >= r) return x
  const t = (x + r) / (2 * r)
  return r * t ** 3 * (2 - t)
}
const blend = 9
const boardSlope = -1.32
const boardFall = -Math.sin(boardSlope) - 0.105
const boardRun = 1 - Math.cos(boardSlope)

const bigBars = [197, 219].map((s, i) => ({
  s,
  x: 0,
  r: 0.62,
  arm: 7.6,
  speed: i ? -0.91 : 0.8,
  gap: [1.1, 4.2],
}))
const obstacles = [...bigBars]
const pads = []
for (const { name, start, end } of stages) {
  const mid = (start + end) / 2
  if (name === 'Карусель') {
    obstacles.push({ s: start, x: 0, r: 0.36, arm: 2.85, speed: start === 32 ? 1.4 : -1.7 })
    for (const x of [-2, 2]) obstacles.push({ s: end - 6, x, r: 0.76 })
    obstacles.push({ s: end, x: 0, r: 0.76 })
  } else if (name === 'Челноки') {
    for (const [i, s] of [start, mid, end].entries())
      obstacles.push({ s, x: 0, r: 1.05, travel: 3.9, rate: 1.9, phase: i * 2.1 })
  } else if (name === 'Пресс') {
    for (const [i, s] of [start, end].entries())
      for (const side of [-1, 1])
        obstacles.push({ s, x: side * 3.6, r: 1.65, travel: side * 1.85, rate: 2.4, phase: i * Math.PI })
  } else if (name === 'Бамперы') {
    for (const [i, s] of [start, mid, end].entries())
      for (const x of i === 1 ? [0] : [-2.7, 2.7])
        obstacles.push({ s, x, r: 1.12, bumper: true })
  } else if (name === 'Турбополосы') {
    for (const [i, s] of [start, mid, end].entries())
      pads.push({ s, x: [0, -2.6, 2.6][i], width: 3.6, length: 5 })
  }
}

// Rendering and collision response use the same lateral motion.
export function movingX(o, time) {
  return o.x + o.travel * Math.sin(time * o.rate + o.phase)
}

for (let i = 0; i < 10; i++) {
  const xs = i % 2 ? [-6.85, -3.4, 0, 3.4, 6.85] : [-5.1, -1.7, 1.7, 5.1]
  for (const x of xs) obstacles.push({ s: 506 + 4 * i, x, r: 0.46, peg: true })
}

// The loop shifts sideways by one lane so its entrance and exit never intersect.
function split(s) {
  for (const start of forks) {
    const t = s - start
    if (t >= 0 && t <= forkLength) {
      // Spread the sideways drift over the loop and ease back over 44 units.
      const drift = (7 / 44) * (ramp(t - 22, 10) - ramp(t - 66, 10))
      const entry = 1.6 * ease(clamp((t - 8) / 22))
      const merge = 8.6 * ease(clamp((t - 66) / (forkLength - 66)))
      return entry + drift - merge
    }
  }
  return 0
}
function tilt(s) {
  for (const start of forks)
    if (s >= start + 22 && s <= start + 66) return ((s - start - 22) * Math.PI) / 22
  const d = Math.min(s - plinko.start, plinko.end - s)
  if (d <= -blend) return 0
  const mix = smooth(clamp((d + blend) / (2 * blend)))
  return Math.atan2(-0.105 - boardFall * mix, 1 - boardRun * mix) + (1 - mix) * Math.atan(0.105)
}
function path(s) {
  let y = -0.105 * s,
    z = -s
  for (const { start, landing } of drops) {
    const fall = Math.max(0, Math.min(s, landing) - start)
    y -= 0.895 * fall
    z += fall * (1 - diskOffset / (landing - start))
  }
  for (const start of forks) {
    const d = 44 * clamp((s - start - 22) / 44),
      angle = (d * Math.PI) / 22
    const t = s - start - 22
    const level = ramp(t, 4) - ramp(t - 44, 4)
    y += 0.105 * level + 7 * (1 - Math.cos(angle))
    z += d - 7 * Math.sin(angle)
  }
  const drop = ramp(s - plinko.start, blend) - ramp(s - plinko.end, blend)
  y -= boardFall * drop
  z += boardRun * drop
  for (const funnel of funnels) {
    const length = funnel.landing - funnel.start
    const bowl = clamp((s - funnel.start) / length)
    y += (0.105 * length - funnel.depth - funnel.fall) * bowl
    z += (length - funnel.offset) * bowl
  }
  return { y, z }
}
const eclipse = {
  stages,
  pads,
  wheels,
  bigBars,
  disks,
  drops,
  forks,
  forkLength,
  plinko,
  funnels,
  freeSections,
  sections,
  split,
  tilt,
  path,
  name: 'Тольяттинское затмение',
  duration: '2 мин 30 сек',
  length: 1502,
  obstacles,
  center,
  divider,
  width: (s) => {
    for (const d of drops)
      if (s >= d.landing && s < d.landing + 22)
        return outer - (outer - 5.4) * ease((s - d.landing) / 22)
    const board = Math.min(s - plinko.start, plinko.end - s)
    return 5.4 + 1.6 * ease(clamp(1 + board / 20))
  },
}

export const maps = [eclipse]
