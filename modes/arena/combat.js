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
export function create(names, random = Math.random) {
  const n = names.length,
    radius = Math.max(6, Math.sqrt(n) * 2.12)
  const offset = random() * Math.PI * 2
  const order = names.map((_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const balls = names.map((name, id) => {
    const a = offset + (order[id] * Math.PI * 2) / n
    const r = radius * (n > 18 && id % 2 ? 0.61 : 0.82)
    return {
      name,
      id,
      x: Math.sin(a) * r,
      z: Math.cos(a) * r,
      yaw: a + Math.PI,
      hp: 100,
      kills: 0,
      weapon: weapons[id % weapons.length],
      spears: 2,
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
  return { balls, random, radius, time: 0, finish: [], shots: [], events: [], alive: n, throws: 0 }
}
function damage(r, b, target, amount, dir) {
  if (target.dead || r.alive <= 1) return
  const t = r.time
  const block = r.random() < 0.19
  const power = amount * (0.8 + r.random() * 0.4) * (block ? 0.32 : 1) * (t - target.hurt < 0.48 ? 0.6 : 1)
  target.hp = Math.max(0, target.hp - power)
  target.hurt = t
  target.block = block
  target.hitDir = dir
  target.vx += Math.sin(dir) * 2.5
  target.vz += Math.cos(dir) * 2.5
  r.events.push({ time: t, x: target.x, z: target.z, dir, block, dead: !target.hp, id: target.id })
  if (target.hp) return
  target.dead = true
  target.action = null
  target.fell = t
  b.kills++
  r.finish.unshift(target)
  if (--r.alive === 1) r.won = t
}
function choose(r, b, alive) {
  const rivals = alive.filter((a) => a !== b && !a.dead)
  if (b.spears) return rivals[Math.floor(r.random() * rivals.length)]
  let best = Infinity,
    enemy
  for (const a of rivals) {
    const score = dist(a, b) * (0.88 + 0.24 * r.random())
    if (score < best) {
      best = score
      enemy = a
    }
  }
  return enemy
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
      b.target = choose(r, b, live)
      b.rethink = t + 1.6 + r.random() * 2
    }
    const a = b.target
    const angle = Math.atan2(a.x - b.x, a.z - b.z)
    const d = dist(b, a),
      w = b.weapon
    if (!b.action || !b.action.hit) face(b, angle)
    if (
      !b.action &&
      t >= b.next &&
      (b.spears || (t > 5.3 && d < w.reach)) &&
      Math.cos(angle - b.yaw) > 0.94
    ) {
      const throwing = b.spears > 0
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
          damage(r, b, enemy, 1.52 * w.period * fury, b.yaw)
        }
      }
      if (elapsed > act.wind * 1.9 + 0.15) b.action = null
    }
    const walk = t < 5.3 || b.action ? 0 : clamp((d - w.reach * 0.8) * 3, -1.7, 3.8)
    const side = t < 5.3 || b.action ? 0 : b.turn * 0.85
    const dx = walk * Math.sin(angle) + side * Math.cos(angle),
      dz = walk * Math.cos(angle) - side * Math.sin(angle)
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
    const m = Math.max(1, Math.hypot(b.x, b.z) / (r.radius - 0.55))
    b.x /= m
    b.z /= m
  }
}
