export const step = 1 / 60
export const keep = 2900
export const defenses = [1980, 1680, 1380, 1080, 780, 480].map((x) => ({ x, hp: 540 }))
export const castleX = 300
export const color = (id) => `hsl(${(195 + id * 137.508) % 360} 82% 55%)`
const stats = {
  guard: [85, 96, 10, 1.15],
  axe: [54, 111, 17, 1.34],
  bow: [39, 86, 8, 1.52],
  general: [190, 107, 31, 1.12],
}
const formation = ['general', 'guard', 'axe', 'axe', 'bow', 'bow']
function soldier(row, kind, i, rand, spawnX) {
  const elite = i >= formation.length
  const [baseHp, speed, power, period] = stats[kind]
  const hp = elite ? baseHp * 2 : baseHp
  return {
    kind,
    row,
    elite,
    x: spawnX ?? (defenses[0].x + 270 + i * 38 + rand() * 9),
    long: i === 3,
    offset: i * 37,
    speed: speed * (0.92 + rand() * 0.16),
    max: hp,
    hp,
    power: elite ? power + 14 : power,
    period,
    hit: -10,
    attack: -10,
    phase: rand() * 6.28,
    walk: 0,
    ready: rand() * 0.55,
  }
}
function reinforce(r, b) {
  // Each tower deals all four classes before repeating one.
  const pool = r.wave.rewards[b.stage]
  if (!pool.length) pool.push(...Object.keys(stats))
  const [kind] = pool.splice(Math.floor(r.random() * pool.length), 1)
  // The fallen tower opens enough space for one new front slot.
  const bow = kind === 'bow'
  const offset = bow ? b.units.filter((u) => u.kind !== 'bow').length * 37 : 0
  for (const u of b.units) if (u.offset >= offset) u.offset += 37
  const unit = soldier(b.id, kind, b.units.length, r.random, gate(b) + offset + (bow ? 12 : 0))
  unit.offset = offset
  b.units.push(unit)
  r.wave.units.push(unit)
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
    stage: 0,
    scroll: defenses[0].x - castleX,
    hp: defenses[0].hp,
    gun: { fire: -10, next: 2 + random() * 4 },
    rank: id + 1,
    change: 0,
    changed: -10,
  }))
  for (const b of balls) b.units = formation.map((kind, i) => soldier(b.id, kind, i, random))
  return {
    balls,
    random,
    time: 0,
    finish: [],
    ranking: [...balls],
    wave: {
      units: balls.flatMap((b) => b.units),
      rewards: defenses.map(() => []),
      t: 0,
      shots: [],
      effects: [],
      queen: { fire: -10, next: 1 + random() * 2 },
      total: keep * names.length,
      damage: 0,
      elapsed: null,
    },
  }
}
export function order(a, b) {
  return b.damage - a.damage || a.tie - b.tie
}
function rank(r) {
  r.ranking.sort(order)
  r.ranking.forEach((b, i) => {
    if (b.rank !== i + 1) {
      b.change = b.rank > i + 1 ? 1 : -1
      b.changed = r.time
      b.rank = i + 1
    }
  })
}
function impact(w, x, row, kind) {
  w.effects.push({ x, row, kind, t: w.t })
}
function gate(b) {
  return defenses[b.stage]?.x ?? castleX
}
function hitStructure(r, unit) {
  const w = r.wave,
    b = r.balls[unit.row]
  b.pending += Math.round(unit.power * (0.66 + 0.68 * r.random()) * (b.boost ? 2.45 : 1))
  impact(w, gate(b), unit.row, 'stone')
}
function resolve(r, s) {
  const w = r.wave
  if (s.arrow) {
    if (s.x === gate(r.balls[s.row])) hitStructure(r, s.unit)
    return
  }
  impact(w, s.x, s.row, 'blast')
  for (const u of r.balls[s.row].units) {
    if (u.hp <= 0) continue
    const d = Math.abs(u.x - s.x)
    if (d > 93) continue
    u.hp = Math.max(0, u.hp - Math.round((1 - d / 128) * ((s.origin ? 95 : 105) + r.random() * 40)))
    u.hit = w.t
    if (!u.hp) u.fell = w.t
  }
}
function fire(r, gun, b, origin) {
  const w = r.wave
  const live = b.units.filter((u) => u.hp > 0)
  // Give the two nearest living fighters an extra quarter-weight each.
  const front = origin ? 0 : Math.min(2, live.length)
  if (front) live.sort((a, b) => a.x - b.x)
  const roll = r.random() * (live.length + front * 0.25)
  const aim = live[Math.floor(roll)] ?? live[Math.floor((roll - live.length) * 4)]
  const flight = 0.68 + r.random() * 0.32
  const travel = aim.moving ? Math.min(aim.x - aim.target, aim.speed * flight * (b.boost ? 1.36 : 1)) : 0
  const x = Math.max(gate(b) + 15, aim.x - travel + (r.random() - 0.5) * 80)
  gun.fire = w.t
  gun.next = w.t + (origin ? 5 + r.random() * 3 : 2.2 + r.random() * 2.2)
  gun.target = x
  gun.row = b.id
  w.shots.push({ origin, x, row: b.id, start: w.t, end: w.t + flight })
}
// Only hits on the shared castle compete for its remaining health.
function score(r) {
  const w = r.wave
  for (const b of r.balls) {
    const obstacle = defenses[b.stage]
    if (!obstacle || !b.pending) continue
    const points = Math.min(b.hp, b.pending)
    b.damage += points
    b.hp -= points
    b.pending = 0
    if (!b.hp) {
      impact(w, obstacle.x, b.id, 'blast')
      reinforce(r, b)
      b.stage++
      b.hp = defenses[b.stage]?.hp ?? 0
    }
  }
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
  const eligible = []
  const best = r.ranking[0].damage
  for (const b of r.balls) {
    b.pending = 0
    const gap = Math.min(1, (best - b.damage) / 320)
    b.cooldown -= dt * (1 + gap * 0.36)
    if (b.cooldown <= 0) {
      b.until = t + 3.4
      b.cooldown = 12 + random() * 6
    }
    b.boost = t < b.until
    let alive = false
    const targetX = gate(b)
    let march = 0
    for (const u of b.units) {
      if (!u.hp) {
        if (t - u.fell < 1.6) continue
        Object.assign(u, { hp: u.max, x: b.scroll + 954 + random() * 12, hit: -10, attack: -10, fell: null })
      }
      alive = true
      const target = targetX + 35 + u.offset + (u.kind === 'bow' ? 12 : 0)
      u.target = target
      u.moving = u.x > target
      if (u.moving) {
        const delta = Math.min(u.x - target, dt * u.speed * (b.boost ? 1.36 : 1))
        march = Math.max(march, delta)
        u.x -= delta
        u.walk += delta / 9
        u.ready = t + 0.16 + u.phase * 0.06
      } else if (t >= u.ready) {
        u.attack = t
        u.ready = t + (b.boost ? 0.8 : 1) * u.period * (0.88 + 0.24 * random())
        if (u.kind === 'bow')
          w.shots.push({ arrow: true, unit: u, from: u.x, row: u.row, x: targetX, start: t, end: t + 0.64 })
        else hitStructure(r, u)
      }
    }
    if (!alive) continue
    // Follow this army until the tower is in fighting position. The last stretch is on foot.
    b.scroll = Math.max(0, targetX - defenses.at(-1).x, b.scroll - Math.min(march, dt * 92 * (b.boost ? 1.36 : 1)))
    eligible.push(b)
    if (defenses[b.stage] && targetX - b.scroll >= castleX + 60 && t >= b.gun.next) fire(r, b.gun, b, targetX)
  }
  if (t >= w.queen.next && eligible.length) {
    const weight = (b) => {
      if (b.damage === r.ranking.at(-1).damage) return 100
      if (b.damage === best) return 175
      return b.damage === r.ranking[1].damage ? 135 : 100
    }
    let roll = random() * eligible.reduce((sum, b) => sum + weight(b), 0)
    const target = eligible.find((b) => (roll -= weight(b)) < 0)
    fire(r, w.queen, target, null)
  }

  for (const shot of w.shots) if (t >= shot.end) resolve(r, shot)
  w.shots = w.shots.filter((s) => t < s.end)
  if (r.balls.some((b) => b.pending)) {
    score(r)
    rank(r)
  }
}
