export const step = 1 / 40
const tau = 2 * Math.PI
const clamp = (v, l, h) => Math.max(l, Math.min(v, h))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const level = (p) => (p >= 75 ? 4 : p >= 42 ? 3 : p >= 24 ? 2 : 1)
export const radius = (p) => Math.min(83, 22 + 16 * Math.log2(p / 12))
function seed(r, f) {
  f.x = 40 + r.random() * (r.w - 80)
  f.y = 40 + r.random() * (r.h - 80)
  f.value = r.random() < 0.14 ? 3 : 1
  f.ready = r.time
}
export function create(names, random = Math.random, aspect = 1.45) {
  const n = names.length
  const ratio = clamp(aspect, 0.48, 2.4)
  const size = Math.sqrt(Math.max(1050000, n * 73000))
  const w = size * Math.sqrt(ratio),
    h = size / Math.sqrt(ratio)
  const offset = random() * tau
  const balls = names.map((name, id) => {
    const angle = offset + (id * tau) / n
    const x = w * (0.5 + 0.43 * Math.cos(angle)),
      y = h * (0.5 + 0.43 * Math.sin(angle))
    return {
      name,
      id,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: angle + Math.PI,
      power: 12,
      hp: 100,
      max: 100,
      food: 0,
      kills: 0,
      next: 0,
      bite: -2,
      hurt: -2,
      grow: -2,
      think: 0,
      temper: random(),
      phase: random() * tau,
    }
  })
  const r = { w, h, random, balls, time: 0, alive: n, finish: [], effects: [], food: [] }
  r.nextFood = 0.15
  r.nextBuff = 12
  return r
}
function gain(b, p, h, t) {
  const old = level(b.power)
  b.power += p
  b.max += h
  b.hp += h
  if (level(b.power) > old) b.grow = t
}
export function consume(r, b, prey) {
  if (b.dead || prey.dead || b === prey) return
  gain(b, prey.power, prey.max, r.time)
  b.kills++
  b.grow = r.time
  prey.dead = true
  prey.fell = r.time
  prey.hp = 0
  r.effects.push({
    x: prey.x,
    y: prey.y,
    id: prey.id,
    to: b,
    start: r.time,
    kind: 'swallow',
    size: radius(prey.power),
  })
  r.finish.unshift(prey)
  if (--r.alive === 1) r.won = r.time
}
function target(r, b, live) {
  if (r.buff) return r.buff
  let aim,
    score = Infinity
  for (const a of live) {
    if (a === b || a.dead) continue
    const cost = distance(a, b) * (1 + (0.2 * a.hp) / a.max)
    if (cost < score) {
      score = cost
      aim = a
    }
  }
  if (score < radius(b.power) + radius(aim.power) + 50) return aim
  let food
  score = Infinity
  for (const f of r.food) {
    if (f.eaten) continue
    const cost = distance(b, f) / (f.value === 3 ? 1.45 : 1)
    if (cost < score) {
      score = cost
      food = f
    }
  }
  return score < 350 ? food : aim
}
export function advance(r, dt = step) {
  const t = (r.time += dt)
  r.effects = r.effects.filter((e) => t - e.start < 0.68)
  if (r.won) {
    if (t - r.won > 1.8 && !r.finish[0].winner) {
      const winner = r.balls.find((b) => !b.dead)
      winner.winner = true
      r.finish.unshift(winner)
    }
    return
  }
  if (t >= r.nextFood && t < 55) {
    const f = {}
    seed(r, f)
    r.food.push(f)
    r.nextFood = t + (0.12 + 0.0014 * t * t) / Math.max(1, r.balls.length / 5)
  }
  if (t >= r.nextBuff && t < 59 && !r.buff) {
    r.buff = {
      kind: r.decide?.(3) ?? Math.floor(r.random() * 3),
      x: r.w * (0.2 + 0.6 * r.random()),
      y: r.h * (0.2 + 0.6 * r.random()),
    }
    r.nextBuff += 16
  }
  const live = r.balls.filter((b) => !b.dead)
  for (const b of live) {
    if (b.dead || r.won) continue
    if (b.regen > t) b.hp = Math.min(b.max, b.hp + dt * 4)
    if (t >= b.think || b.aim?.dead || b.aim?.eaten || (r.buff && b.aim !== r.buff)) {
      b.aim = target(r, b, live)
      b.think = t + 0.12 + r.random() * 0.12
    }
    const a = b.aim
    const hunting = a.id !== undefined
    const reach = radius(b.power) + (hunting ? radius(a.power) : 6)
    const d = distance(b, a)
    const heading = Math.atan2(a.y - b.y, a.x - b.x)
    const angle = heading - b.angle
    b.angle += clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -7 * dt, 7 * dt)
    const speed = 120 + Math.min(50, b.power * 0.8) + Math.max(0, t - 52) * 6
    const near = hunting && d < reach + 12
    const drive = near ? (t - b.bite < 0.24 ? -105 : clamp((d - reach) * 6, -85, 80)) : speed
    const orbit = near ? 67 * Math.sin(b.phase + t * 0.82) : 0
    b.vx += 0.18 * (drive * Math.cos(b.angle) - orbit * Math.sin(b.angle) - b.vx)
    b.vy += 0.18 * (drive * Math.sin(b.angle) + orbit * Math.cos(b.angle) - b.vy)
    b.x = clamp(b.x + b.vx * dt, 36, r.w - 36)
    b.y = clamp(b.y + b.vy * dt, 36, r.h - 36)
    if (!hunting && d < reach) {
      a.eaten = true
      if (a === r.buff) {
        b[['claw', 'armor', 'regen'][a.kind]] = t + 10
        b.grow = t
        r.buff = null
        continue
      }
      gain(b, a.value, 2 * a.value, t)
      b.food += a.value
      b.bite = t
      r.effects.push({ x: a.x, y: a.y, start: t, kind: 'food', value: a.value })
    } else if (near && t >= b.next && Math.cos(angle) > 0.55) {
      b.bite = t
      b.next = t + 1.14 + r.random() * 0.48
      const damage = Math.max(
        1,
        Math.round(
          (3.8 + 0.7 * level(b.power) + 0.035 * b.power) *
            (b.claw > t ? 1.6 : 1) *
            (a.armor > t ? 0.55 : 1) *
            (0.72 + r.random() * 0.62) *
            (Math.min(1, 0.41 + 0.043 * (r.balls.length - 2)) +
              Math.max(0, t - 55) ** 2 * (0.014 + 0.001 * r.balls.length)),
        ),
      )
      a.hp -= damage
      a.hurt = t
      a.vx += Math.cos(heading) * 105
      a.vy += Math.sin(heading) * 105
      r.effects.push({ x: a.x, y: a.y, start: t, kind: 'hit', value: damage })
      if (a.hp <= 0) consume(r, b, a)
    }
  }
  r.food = r.food.filter((f) => !f.eaten)
  for (const b of live)
    if (!b.dead) {
      for (const a of live) {
        if (a.dead || a.id >= b.id) continue
        const d = distance(a, b),
          overlap = 0.91 * (radius(a.power) + radius(b.power)) - d
        if (overlap <= 0 || !d) continue
        const x = ((b.x - a.x) * overlap) / (2 * d),
          y = ((b.y - a.y) * overlap) / (2 * d)
        a.x -= x
        a.y -= y
        b.x += x
        b.y += y
      }
    }
  for (const b of live) {
    b.x = clamp(b.x, 35, r.w - 35)
    b.y = clamp(b.y, 35, r.h - 35)
  }
}
