import { movingX } from './maps.js'
import { updatePhase, puddleWidth, puddleLength } from './phases.js'
export const step = 1 / 120
import { enter, simulateFree, radius } from './free.js'
export { radius }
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

export function createRace(names, map, shuffle = true, random = Math.random) {
  const balls = names.map((name, id) => {
    const row = Math.floor(id / 6)
    return {
      name,
      id,
      x: ((id % 6) - (Math.min(6, names.length - row * 6) - 1) / 2) * 1.58,
      s: -row * 1.6,
      v: 0,
      u: 0,
      phase: random() * Math.PI * 2,
    }
  })
  if (shuffle) {
    for (let i = balls.length - 1; i > 0; i--) {
      const a = balls[i],
        b = balls[Math.floor(random() * (i + 1))]
      ;[a.x, b.x] = [b.x, a.x]
      ;[a.s, b.s] = [b.s, a.s]
    }
  }
  return { random, map, balls, time: 0, finish: [], phase: -1 }
}

// Coordinates follow the slope. u is lateral speed and v is downhill speed.
function collide(b, x, s, r, u, v, other, rebound = 0.54) {
  const dx = b.x - x,
    ds = b.s - s
  const d = Math.hypot(dx, ds)
  if (d >= radius + r) return
  const nx = d ? dx / d : 1,
    ns = d ? ds / d : 0
  const share = other ? 0.5 : 1
  const push = (radius + r - d) * share
  const impulse = Math.max(0, (u - b.u) * nx + (v - b.v) * ns) * (1 + rebound) * share
  b.x += push * nx
  b.s += push * ns
  b.u += impulse * nx
  b.v += impulse * ns
  if (other) {
    other.x -= push * nx
    other.s -= push * ns
    other.u -= impulse * nx
    other.v -= impulse * ns
  }
}

function hitSpinner(b, o, t, map) {
  if (o.gap) {
    const edge = map.width(b.s) - radius
    b.x = Math.min(edge, Math.max(-edge, b.x))
  }
  // The rendered bar is rigid in world space even where the road bends.
  const c = Math.cos(t * o.speed),
    h = Math.sin(t * o.speed)
  const dx = b.x + map.center(b.s) - map.center(o.s) - o.x
  const ds = b.s - o.s
  let along = Math.max(-o.arm, Math.min(o.arm, dx * c + ds * h))
  if (o.gap) {
    const [a, end] = o.gap
    const d = Math.abs(along)
    if (d > a && d < end) along = Math.sign(along) * (d - a < end - d ? a : end)
  }
  const across = Math.max(-o.r, Math.min(o.r, ds * c - dx * h))
  const x = along * c - across * h,
    s = along * h + across * c
  const d = Math.hypot(dx - x, ds - s)
  if (d >= radius) return
  const nx = d > 1e-8 ? (dx - x) / d : h,
    ns = d > 1e-8 ? (ds - s) / d : -c
  // Project the contact normal back onto the track coordinates (x, s).
  const slope = (map.center(b.s + 0.01) - map.center(b.s - 0.01)) / 0.02
  const lateral = nx,
    downhill = ns + slope * nx
  const norm2 = lateral * lateral + downhill * downhill
  const push = (radius - d) / norm2
  const speed = o.speed * (x * ns - s * nx) - b.u * lateral - b.v * downhill
  const impulse = (Math.max(0, speed) * 1.54) / norm2
  // At a rail the blade can only push along the road.
  if (o.gap && Math.abs(b.x + lateral * push) > map.width(b.s) - radius) {
    b.s += (radius - d) / (Math.abs(downhill) > 0.1 ? downhill : (Math.sign(downhill) || -1) * 0.1)
    if (Math.abs(downhill) > 0.1) b.v += Math.max(0, speed) / downhill
    return
  }
  b.x += lateral * push
  b.s += downhill * push
  b.u += lateral * impulse
  b.v += downhill * impulse
}

function hitWheel(b, wheel, t, edge) {
  const ds = b.s - wheel.s
  const limit = wheel.depth / 2 + radius
  if (Math.abs(ds) >= limit) return
  const angle = wheel.speed * t + wheel.phase
  const c = Math.cos(angle)
  const offset = (radius - wheel.height - 0.105 * ds) * Math.sin(angle)
  const across = b.x * c + offset
  const clearance = wheel.gap / 2 - radius
  if (Math.abs(across) <= clearance) return
  // Inside the slit, the rotating edge carries the marble sideways.
  const entry = b.old - wheel.s
  if (Math.abs(entry) < limit - 1e-6 && Math.abs(c) > 0.001) {
    const x = (Math.sign(across) * clearance - offset) / c
    if (Math.abs(x) <= edge) {
      b.u = Math.max(-12, Math.min(12, b.u + (x - b.x) / step))
      b.x = x
      return
    }
  }
  // The face blocks entry. If the slit closes against a rail, eject to the near side.
  const side = entry < 0 ? -1 : 1
  b.s = wheel.s + side * limit
  b.v = side * Math.abs(b.v) * 0.24
}

export function advance(race) {
  const { balls, map, finish } = race
  const t = (race.time += step)
  updatePhase(race)
  const held = race.event?.kind === 2 && race.event.hit ? race.event.target : null
  for (const [i, b] of balls.entries()) {
    if (b.time) continue
    b.old = b.s
    if (b.free || b === held) continue
    if (b.s >= map.plinko.start && b.s < map.plinko.end) {
      // Gravity along the pegboard. Only collisions change the lateral direction.
      b.v += (36 * Math.sin(-map.tilt(b.s)) - 1.65 * b.v) * step
      b.u *= Math.exp(-0.32 * step)
    } else {
      b.v += (13.25 + (b.boost > t ? 5 : 0) + 1.6 * Math.sin(t * 2 + b.phase) - b.v) * 1.55 * step
      b.u += (4 * Math.sin(t * 2.7 + b.phase) + 3 * Math.sin(b.s / 16) - b.u * 1.2) * step
    }
    const pool = race.event
    b.slow =
      pool?.kind === 3 &&
      pool.hit &&
      ((b.x - pool.x) / puddleWidth) ** 2 + ((b.s - pool.s) / puddleLength) ** 2 < 1
    if (b.slow) {
      b.v *= Math.exp(-7 * step)
      b.u *= Math.exp(-5 * step)
    }
    for (const start of map.forks) {
      const d = b.s - start
      if (d >= 0 && d < map.forkLength) {
        b.lane ||= Math.sign(b.x) || 1
        if (d >= 6 && d < 66) {
          const speed = Math.sqrt(24 ** 2 - 2 * 12 * 7 * (1 - Math.cos(map.tilt(b.s))))
          b.v = Math.max(b.v, Math.min(speed, b.v + 50 * step))
        }
      } else if (d >= map.forkLength && d < map.forkLength + 2) b.lane = 0
    }
    b.x += b.u * step
    b.s += b.v * step
    if (held) collide(b, held.x, held.s, radius, 0, 0)
    for (let j = 0; j < i; j++) {
      const a = balls[j]
      if (a !== held && !a.time && !a.free && !(b.lane * a.lane < 0) && Math.abs(a.s - b.s) < 2 * radius)
        collide(b, a.x, a.s, radius, a.u, a.v, a)
    }
  }
  const group = balls.filter((b) => b.free)
  if (group.length) simulateFree(group, t, step)
  for (const b of balls) {
    if (b.time || b.free || b === held) continue
    const section = map.freeSections.find((f) => b.old < f.start && b.s >= f.start)
    if (section) {
      enter(b, section)
      continue
    }
    const clearance = b.lane ? radius * map.divider(b.s) : 0
    if (b.lane && b.x * b.lane < clearance) {
      b.x = clearance * b.lane
      b.u = Math.abs(b.u) * 0.7 * b.lane
    }
    for (const o of map.obstacles) {
      if (Math.abs(o.s - b.s) > (o.arm || 0) + o.r + radius) continue
      if (o.arm) {
        hitSpinner(b, o, t, map)
        // Recheck the corner after the rail restricts lateral displacement.
        if (o.gap) {
          for (let pass = 0; pass < 5; pass++) hitSpinner(b, o, t, map)
        }
      } else if (o.travel) {
        const u = o.travel * o.rate * Math.cos(t * o.rate + o.phase)
        collide(b, movingX(o, t), o.s, o.r, u, 0)
      } else collide(b, o.x, o.s, o.r, 0, 0, null, o.bumper ? 1.12 : 0.54)
    }
    const edge = map.width(b.s) - radius
    if (Math.abs(b.x) > edge) {
      b.x = Math.sign(b.x) * edge
      b.u = -Math.sign(b.x) * Math.abs(b.u) * 0.72
    }
    for (const pad of map.pads) {
      if (Math.abs(b.s - pad.s) < pad.length / 2 && Math.abs(b.x - pad.x) < pad.width / 2)
        b.v = Math.max(b.v, 24)
    }
    for (const wheel of map.wheels) hitWheel(b, wheel, t, edge)
  }
  for (const b of balls) {
    if (!b.time && b.s >= map.length) {
      b.time = t - step + (step * (map.length - b.old)) / (b.s - b.old)
      finish.push(b)
      finish.sort((a, b) => a.time - b.time)
    }
  }
}
