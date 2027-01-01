import { fieldFor, contain, clearance } from './field.js'
export const step = 1 / 60
export const weapons = [
  { name: 'Гладиус', type: 'thrust', reach: 1.75, period: 1.23, wind: 0.34 },
  { name: 'Секира', type: 'chop', reach: 2.08, period: 1.85, wind: 0.59 },
  { name: 'Молот', type: 'smash', reach: 2.04, period: 2.05, wind: 0.68 },
  { name: 'Сабля', type: 'slash', reach: 1.96, period: 1.42, wind: 0.39 },
  { name: 'Трезубец', type: 'jab', reach: 2.4, period: 1.68, wind: 0.48 },
  { name: 'Булава', type: 'swing', reach: 1.82, period: 1.55, wind: 0.46 },
]
export const hue = (id) => (id * 137.508 + 9) % 360
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export function create(names, random = Math.random, aspect = 1.4) {
  const n = names.length,
    field = fieldFor(n, aspect)
  const offset = random() * Math.PI * 2
  const order = names.map((_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const balls = names.map((name, id) => {
    const a = offset + (order[id] * Math.PI * 2) / n
    const r = n > 18 && id % 2 ? 0.61 : 0.82
    return {
      name,
      id,
      x: Math.sin(a) * r * field.x,
      z: Math.cos(a) * r * field.z,
      yaw: a + Math.PI,
      hp: 100,
      kills: 0,
      weapon: weapons[id % weapons.length],
      spears: 2,
      spearAt: order[id] % 2 ? 4 + random() * 3 : 0,
      next: 0.12 + random() * 1.14,
      phase: random() * 6.28,
      turn: random() < 0.5 ? 1 : -1,
      stride: 0,
      vx: 0,
      vz: 0,
      hurt: -2,
      hitDir: 0,
    }
  })
  return {
    balls,
    random,
    field,
    time: 0,
    finish: [],
    shots: [],
    events: [],
    alive: n,
    throws: 0,
    volleys: [],
    arrowKills: 0,
  }
}
function damage(r, b, target, amount, dir) {
  if (target.dead || r.alive <= 1) return
  const t = r.time
  const block = !!b && r.random() < 0.19
  const power = !b
    ? amount
    : amount * (0.8 + r.random() * 0.4) * (block ? 0.32 : 1) * (t - target.hurt < 0.48 ? 0.6 : 1)
  target.hp = Math.max(0, target.hp - power)
  target.hurt = t
  target.block = block
  target.hitDir = dir
  if (b && b !== target.target && t > target.rethink - 0.8) {
    target.attacker = b
    target.rethink = t + 0.18
  }
  target.vx += Math.sin(dir) * 2.5
  target.vz += Math.cos(dir) * 2.5
  r.events.push({ time: t, x: target.x, z: target.z, dir, block, dead: !target.hp, id: target.id })
  if (target.hp) return
  target.dead = true
  target.action = null
  target.fell = t
  if (b) b.kills++
  else r.arrowKills++
  r.finish.unshift(target)
  if (--r.alive === 1) r.won = t
}
function choose(r, b, alive) {
  const rivals = alive.filter((a) => a !== b && !a.dead)
  if (b.spears && r.time >= b.spearAt) return rivals[Math.floor(r.random() * rivals.length)]
  let best = Infinity,
    enemy
  for (const a of rivals) {
    if (rivals.length > 1 && a === b.target && r.time - b.engaged > 4) continue
    const score =
      dist(a, b) * 0.72 + r.random() * 2.2 + (a === b.target ? 3.8 : 0) - (a === b.attacker ? 1.8 : 0)
    if (score < best) {
      best = score
      enemy = a
    }
  }
  return enemy
}
export const commands = [25, 49]
export const zoneRadius = 2.65
function barrage(r, live) {
  const t = r.time
  if (t + 1e-8 >= commands[r.volleys.length]) {
    const target = live[Math.floor(r.random() * live.length)]
    const kind = r.decide?.(3) ?? Math.floor(r.random() * 3)
    const width = (r.field.x * 2) / 3
    const strip = width * Math.max(-1, Math.min(1, Math.round(target.x / width)))
    r.volleys.push({
      kind,
      width,
      strip,
      x: target.x,
      z: target.z,
      start: t,
      end: t + 3,
      done: false,
      hits: [],
    })
  }
  const v = r.volleys.at(-1)
  if (!v || v.done) return
  if (t + 1e-8 < v.end) return v.kind ? undefined : v
  v.done = true
  // Resolve simultaneous hits in health order so a lethal volley can leave a survivor.
  for (const a of live
    .filter(
      (a) =>
        v.kind === 1 || (v.kind === 2 ? Math.abs(a.x - v.strip) <= v.width / 2 : dist(a, v) <= zoneRadius),
    )
    .sort((a, b) => a.hp - b.hp)) {
    if (r.alive === 1) break
    v.hits.push(a.id)
    damage(r, null, a, v.kind === 1 ? 6 : v.kind === 2 ? 13 : 10, Math.atan2(a.x - v.x, a.z - v.z))
  }
}
function escape(r, b, v) {
  if (!v || b.hp >= 50 || dist(b, v) > zoneRadius + (b.evading ? 0.32 : 0)) return
  // Find the shortest exit that stays inside the wall.
  let best = Infinity,
    angle
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const x = v.x + Math.sin(a) * (zoneRadius + 0.6),
      z = v.z + Math.cos(a) * (zoneRadius + 0.6)
    if (clearance(r.field, x, z) < 0.6) continue
    const d = Math.hypot(x - b.x, z - b.z)
    if (d < best) {
      best = d
      angle = Math.atan2(x - b.x, z - b.z)
    }
  }
  return angle
}
function face(b, angle) {
  const d = angle - b.yaw
  b.yaw += clamp(Math.atan2(Math.sin(d), Math.cos(d)), -0.19, 0.19)
}
export function advance(r, dt = step) {
  const t = (r.time += dt)
  if (r.won) {
    if (t - r.won > 2.2 && !r.finish[0].winner) {
      const winner = r.balls.find((b) => !b.dead)
      winner.winner = true
      r.finish.unshift(winner)
    }
    return
  }
  const live = r.balls.filter((b) => !b.dead)
  const volley = barrage(r, live)
  for (const p of r.shots) {
    if (t >= p.end && !p.done) {
      p.done = true
      if (Math.hypot(p.target.x - p.tx, p.target.z - p.tz) < 1.1) damage(r, p.owner, p.target, 5.6, p.angle)
    }
  }
  r.shots = r.shots.filter((p) => !p.done)
  for (const b of live) {
    if (b.dead || r.won) continue
    if (!b.target || b.target.dead || (!b.action && t > b.rethink)) {
      const nextTarget = choose(r, b, live)
      if (nextTarget !== b.target) b.engaged = t
      b.target = nextTarget
      b.attacker = null
      b.rethink = t + 1.55 + r.random() * 1.25
    }
    const exit = escape(r, b, volley)
    if (b.evading && exit === undefined) {
      b.target = live.filter((o) => o !== b && !o.dead).sort((a, c) => dist(a, b) - dist(c, b))[0]
      b.rethink = t + 1.65
      b.engaged = t
    }
    const a = b.target
    b.evading = exit !== undefined
    if (b.evading) {
      if (b.action && !b.action.hit) b.next = t
      b.action = null
    }
    const angle = exit ?? Math.atan2(a.x - b.x, a.z - b.z)
    const throwing = b.spears > 0 && t >= b.spearAt
    const d = dist(b, a),
      w = b.weapon
    if (!b.action || !b.action.hit) face(b, angle)
    if (
      !b.action &&
      t >= b.next &&
      !b.evading &&
      (throwing || d < w.reach) &&
      Math.cos(angle - b.yaw) > 0.94
    ) {
      const wind = throwing ? 0.54 : w.wind
      b.action = { start: t, wind, type: throwing ? 'throw' : w.type, target: a }
      b.next = t + (throwing ? 2.05 : w.period) * (0.89 + 0.22 * r.random())
      if (r.random() < 0.38) b.turn *= -1
    }
    const act = b.action
    if (act) {
      const elapsed = t - act.start
      if (!act.hit && elapsed >= act.wind) {
        act.hit = true
        const enemy = act.target
        if (act.type === 'throw') {
          b.spears--
          b.spearAt = b.next - 0.3
          r.throws++
          b.target = null
          r.shots.push({
            owner: b,
            target: enemy,
            start: t,
            end: t + 0.22 + dist(b, enemy) / 18,
            x: b.x,
            z: b.z,
            tx: enemy.x,
            tz: enemy.z,
            angle: b.yaw,
          })
        } else if (!enemy.dead && dist(b, enemy) < w.reach + 0.42) {
          const fury = 1 + Math.max(0, t - 46) ** 2 * (0.009 + 0.00032 * r.balls.length)
          damage(r, b, enemy, 1.39 * w.period * fury, b.yaw)
        }
      }
      if (elapsed > act.wind * 1.9 + 0.15) b.action = null
    }
    const walk = b.evading ? 4.6 : throwing || b.action ? 0 : clamp((d - w.reach * 0.8) * 3, -1.7, 3.8)
    const side = b.evading || throwing || b.action ? 0 : b.turn * 0.85
    let dx = walk * Math.sin(angle) + side * Math.cos(angle),
      dz = walk * Math.cos(angle) - side * Math.sin(angle)
    // After an escape, keep fighting and redirect inward pursuit along the rim.
    if (volley && b.hp < 50 && !b.evading && !b.action) {
      const range = dist(b, volley)
      const nx = (b.x - volley.x) / range,
        nz = (b.z - volley.z) / range
      const inward = -(dx * nx + dz * nz)
      if (range < zoneRadius + 0.65 && inward > 0) {
        let dir = Math.sign((a.x - b.x) * nz - (a.z - b.z) * nx) || b.turn
        if (clearance(r.field, b.x + dir * nz * 0.65, b.z - dir * nx * 0.65) < 0.55) dir = -dir
        const speed = Math.max(1.45, Math.hypot(dx, dz))
        const outward = Math.max(0, zoneRadius + 0.36 - range) * 5
        dx = dir * nz * speed + nx * outward
        dz = -dir * nx * speed + nz * outward
      }
    }
    b.vx += (dx - b.vx) * 0.15
    b.vz += (dz - b.vz) * 0.15
    b.x += b.vx * dt
    b.z += b.vz * dt
    b.stride += Math.hypot(b.vx, b.vz) * dt * 4.6
  }
  for (const b of live) {
    if (b.dead) continue
    for (const a of live) {
      if (a.dead || a.id >= b.id) continue
      const d = dist(b, a)
      if (d >= 1.13 || !d) continue
      const f = ((1.13 - d) / d) * 0.5
      const x = (b.x - a.x) * f,
        z = (b.z - a.z) * f
      b.x += x
      b.z += z
      a.x -= x
      a.z -= z
    }
  }
  for (const b of live) if (!b.dead) contain(r.field, b)
}
