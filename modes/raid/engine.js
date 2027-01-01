export const step = 1 / 60
export const wall = 380,
  keep = 415
export const color = (id) => `hsl(${(195 + id * 137.508) % 360} 82% 55%)`
const stats = {
  guard: [85, 96, 10, 1.15],
  axe: [54, 111, 17, 1.34],
  bow: [39, 86, 8, 1.52],
  general: [190, 107, 31, 1.12],
}
function launch(r) {
  const b = r.balls[r.turn]
  b.started = true
  const rand = r.random
  const units = []
  for (let i = 0; i < 16; i++) {
    const boss = i === 0
    const row = boss ? 1 : (i - 1) % 3
    const col = boss ? 0 : Math.floor((i - 1) / 3)
    const kind = boss ? 'general' : col === 0 ? 'guard' : col < 3 ? 'axe' : 'bow'
    const [hp, speed, power, period] = stats[kind]
    units.push({
      kind,
      row,
      x: (boss ? 775 : 835 + col * 72) + rand() * 23,
      long: col === 2,
      offset: boss ? 0 : col * 39 + (row === 1 ? 48 : 0),
      speed: speed * (0.92 + rand() * 0.16),
      max: hp,
      hp,
      power,
      period,
      hit: -10,
      attack: -10,
      phase: rand() * 6.28,
      walk: 0,
      ready: rand() * 0.55,
    })
  }
  r.wave = {
    b,
    units,
    t: 0,
    shots: [],
    effects: [],
    guns: [
      { next: 1, fire: -10 },
      { next: 1.75, fire: -10 },
    ],
    rally: 5 + rand() * 2,
    breach: null,
    reinforced: -10,
    ammo: 10,
  }
}
export function create(names, random = Math.random) {
  if (!names.length) throw Error('Нужен хотя бы один генерал')
  const balls = names.map((name, id) => ({ name, id, tie: random(), damage: 0, started: false }))
  const r = { balls, random, finish: [], time: 0, turn: 0, rate: Math.min(5, Math.max(1, names.length / 5)) }
  launch(r)
  return r
}
function impact(w, x, row, kind) {
  w.effects.push({ x, row, kind, t: w.t })
}
function hitWall(r, unit) {
  const w = r.wave,
    b = w.b
  const amount = Math.round(unit.power * (0.78 + 0.44 * r.random()) * (w.boost ? 1.55 : 1))
  b.damage = Math.min(wall + keep, b.damage + amount)
  if (w.breach === null && b.damage >= wall) w.breach = w.t
  impact(w, w.breach === null ? 350 : 236, unit.row, 'stone')
}
function resolve(r, s) {
  const w = r.wave
  if (s.arrow) return hitWall(r, s.unit)
  impact(w, s.x, s.row, 'blast')
  for (const u of w.units) {
    if (u.hp <= 0) continue
    const d = Math.hypot(u.x - s.x, (u.row - s.row) * 66)
    if (d > 93) continue
    u.hp = Math.max(0, u.hp - Math.round((1 - d / 128) * (72 + r.random() * 31)))
    u.hit = w.t
    if (!u.hp) u.fell = w.t
  }
}
export function order(a, b) {
  return (a.elapsed ?? Infinity) - (b.elapsed ?? Infinity) || b.damage - a.damage || a.tie - b.tie
}
function simulate(r, dt) {
  const w = r.wave,
    t = (w.t += dt),
    b = w.b,
    random = r.random
  w.effects = w.effects.filter((e) => t - e.t < 0.85)
  if (b.elapsed != null) {
    if (t - b.elapsed > 1.45) {
      r.finish.push(b)
      r.finish.sort(order)
      if (++r.turn < r.balls.length) launch(r)
    }
    return
  }
  const general = w.units[0]
  w.boost = general.hp > 0 && t >= w.rally && t < w.rally + 3.1
  const gate = w.breach === null ? 350 : 236
  for (const u of w.units) {
    if (!u.hp) continue
    const target = gate + 32 + u.offset + (u.kind === 'bow' ? 155 : 0)
    u.moving = u.x > target
    if (u.moving) {
      const delta = Math.min(u.x - target, dt * u.speed * (w.boost ? 1.36 : 1))
      u.x -= delta
      u.walk += delta / 9
      u.ready = t + 0.16 + u.phase * 0.06
    } else if (t >= u.ready) {
      u.attack = t
      u.ready = t + u.period * (0.88 + 0.24 * random())
      if (u.kind === 'bow')
        w.shots.push({ arrow: true, unit: u, from: u.x, row: u.row, x: gate, start: t, end: t + 0.64 })
      else hitWall(r, u)
    }
  }
  for (const shot of w.shots) if (t >= shot.end) resolve(r, shot)
  w.shots = w.shots.filter((s) => t < s.end)
  const live = w.units.filter((u) => u.hp)
  if (b.damage === wall + keep) {
    b.elapsed = t
    b.taken = true
    w.shots = []
    w.boost = false
    for (let i = 0; i < 3; i++) impact(w, 60 + i * 77, i, 'blast')
    return
  }
  // Existing survivors keep fighting while reserves march to the breached gate.
  if (live.length <= 6 && (t - w.reinforced > 5 || !live.length)) {
    w.reinforced = t
    for (const u of w.units) {
      if (u.hp || u.kind === 'general') continue
      Object.assign(u, {
        hp: u.max,
        x: 1060 + u.offset + random() * 54,
        hit: -10,
        attack: -10,
        fell: null,
        moving: true,
      })
      live.push(u)
    }
  }
  for (const [gun, g] of w.guns.entries()) {
    if (t < g.next || !w.ammo) continue
    w.ammo--
    const aim = live[Math.floor(random() * live.length)]
    const flight = 0.68 + random() * 0.32
    const x = Math.max(gate + 15, aim.x - (aim.moving ? aim.speed * flight : 0) + (random() - 0.5) * 95)
    g.fire = t
    g.next = t + 2.42 + random() * 0.62
    g.target = x
    g.row = aim.row
    w.shots.push({ gun, x, row: aim.row, start: t, end: t + flight })
  }
}
export function advance(r, dt = step) {
  if (r.turn >= r.balls.length) return
  r.time += dt
  const slices = Math.ceil(r.rate)
  for (let i = 0; i < slices && r.turn < r.balls.length; i++) simulate(r, (dt * r.rate) / slices)
}
