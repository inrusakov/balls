export const step = 1 / 60
export const wall = 2350,
  keep = 2950
export const color = (id) => `hsl(${(195 + id * 137.508) % 360} 82% 55%)`
const stats = {
  guard: [85, 96, 10, 1.15],
  axe: [54, 111, 17, 1.34],
  bow: [39, 86, 8, 1.52],
  general: [190, 107, 31, 1.12],
}
function squad(row, rand) {
  const units = []
  for (const [i, kind] of ['general', 'guard', 'axe', 'axe', 'bow', 'bow'].entries()) {
    const [hp, speed, power, period] = stats[kind]
    units.push({
      kind,
      row,
      x: 595 + i * 62 + rand() * 23,
      long: i === 3,
      offset: i * 56,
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
  return units
}
export function create(names, random = Math.random) {
  if (!names.length) throw Error('Нужен хотя бы один генерал')
  const balls = names.map((name, id) => ({
    name,
    id,
    damage: 0,
    tie: random(),
    cooldown: 3 + random() * 9,
    until: 0,
    next: 1 + random() * 5,
    rank: id + 1,
    change: 0,
    changed: -10,
  }))
  return {
    balls,
    random,
    time: 0,
    finish: [],
    ranking: [...balls],
    wave: {
      units: balls.flatMap((b) => squad(b.id, random)),
      t: 0,
      shots: [],
      effects: [],
      guns: [{ fire: -10 }, { fire: -10 }],
      wall: wall * names.length,
      total: (wall + keep) * names.length,
      damage: 0,
      breach: null,
      elapsed: null,
    },
  }
}
export function order(a, b) {
  return b.damage - a.damage || a.tie - b.tie
}
function rank(r) {
  const old = r.ranking[0]
  r.ranking.sort(order)
  r.ranking.forEach((b, i) => {
    if (b.rank !== i + 1) {
      b.change = b.rank > i + 1 ? 1 : -1
      b.changed = r.time
      b.rank = i + 1
    }
  })
  if (old !== r.ranking[0] && old.damage && r.time - (r.wave.pass ?? -5) > 4) r.wave.pass = r.time
}
function impact(w, x, row, kind) {
  w.effects.push({ x, row, kind, t: w.t })
}
function hitWall(r, unit) {
  const w = r.wave,
    b = r.balls[unit.row]
  b.pending += Math.round(unit.power * (0.66 + 0.68 * r.random()) * (b.boost ? 2.45 : 1))
  impact(w, w.breach === null ? 350 : 236, unit.row, 'stone')
}
function resolve(r, s) {
  const w = r.wave
  if (s.arrow) return hitWall(r, s.unit)
  impact(w, s.x, s.row, 'blast')
  for (let i = s.row * 6; i < s.row * 6 + 6; i++) {
    const u = w.units[i]
    if (u.hp <= 0) continue
    const d = Math.abs(u.x - s.x)
    if (d > 93) continue
    u.hp = Math.max(0, u.hp - Math.round((1 - d / 128) * (72 + r.random() * 31)))
    u.hit = w.t
    if (!u.hp) u.fell = w.t
  }
}
// Split the last hit proportionally among simultaneous attackers.
function score(r) {
  const w = r.wave
  const sum = r.balls.reduce((n, b) => n + b.pending, 0)
  if (!sum) return
  const points = Math.min(w.total - w.damage, sum)
  if (sum > points) {
    let remaining = points
    const attackers = r.balls.filter((b) => b.pending)
    for (const b of attackers) {
      const share = (b.pending * points) / sum
      b.pending = Math.floor(share)
      b.rest = share - b.pending
      remaining -= b.pending
    }
    attackers.sort((a, b) => b.rest - a.rest || a.tie - b.tie)
    for (let i = 0; i < remaining; i++) attackers[i].pending++
  }
  for (const b of r.balls) b.damage += b.pending
  w.damage += points
  if (w.damage >= w.wall && w.breach == null) w.breach = w.t
  if (w.damage === w.total) {
    w.elapsed = w.t
    w.shots = []
    for (let i = 0; i < 3; i++) impact(w, 60 + i * 77, -1, 'blast')
  }
}
export function advance(r, dt = step) {
  if (r.finish.length) return
  const w = r.wave,
    random = r.random,
    t = (w.t += dt)
  w.effects = w.effects.filter((e) => t - e.t < 0.85)
  if (w.elapsed != null) {
    if (t - w.elapsed >= 1.45) r.finish = [...r.ranking]
    return
  }
  r.time = t
  const gate = w.breach == null ? 350 : 236
  const best = r.ranking[0].damage,
    previous = w.damage
  for (const b of r.balls) {
    b.pending = 0
    const gap = Math.min(1, (best - b.damage) / 320)
    b.cooldown -= dt * (1 + gap * 0.36)
    if (b.cooldown <= 0) {
      b.until = t + 3.4
      b.cooldown = 12 + random() * 6
    }
    b.boost = t < b.until
    const live = []
    for (let j = b.id * 6; j < b.id * 6 + 6; j++) {
      const u = w.units[j]
      if (!u.hp) {
        if (t - u.fell < 1.6) continue
        Object.assign(u, { hp: u.max, x: 930 + random() * 84, hit: -10, attack: -10, fell: null })
      }
      live.push(u)
      const target = gate + 32 + u.offset + (u.kind === 'bow' ? 65 : 0)
      u.moving = u.x > target
      if (u.moving) {
        const delta = Math.min(u.x - target, dt * u.speed * (b.boost ? 1.36 : 1))
        u.x -= delta
        u.walk += delta / 9
        u.ready = t + 0.16 + u.phase * 0.06
      } else if (t >= u.ready) {
        u.attack = t
        u.ready = t + (b.boost ? 0.8 : 1) * u.period * (0.88 + 0.24 * random())
        if (u.kind === 'bow')
          w.shots.push({ arrow: true, unit: u, from: u.x, row: u.row, x: gate, start: t, end: t + 0.64 })
        else hitWall(r, u)
      }
    }
    if (t < b.next || !live.length) continue
    const gun = Math.floor(random() * 2),
      g = w.guns[gun]
    const aim = live[Math.floor(random() * live.length)]
    const flight = 0.68 + random() * 0.32
    const x = Math.max(gate + 15, aim.x - (aim.moving ? aim.speed * flight : 0) + (random() - 0.5) * 95)
    g.fire = t
    b.next = t + 3.2 + random() * 3.5
    g.target = x
    g.row = aim.row
    w.shots.push({ gun, x, row: aim.row, start: t, end: t + flight })
  }

  for (const shot of w.shots) if (t >= shot.end) resolve(r, shot)
  w.shots = w.shots.filter((s) => t < s.end)
  score(r)
  if (w.damage !== previous) rank(r)
}
