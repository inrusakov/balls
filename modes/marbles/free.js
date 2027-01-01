import { Vector3 } from 'three'

export const radius = 0.64
export const slot = 0.8
export const diskOffset = 5.5
export const inner = 1.42,
  outer = 7.35,
  thickness = 0.54
const normal = new Vector3(),
  relative = new Vector3(),
  point = new Vector3()
const up = new Vector3(0, 1, 0)

// Local axes follow the rendered scene. The road runs towards negative Z.
export function enter(b, section) {
  const vel = new Vector3(b.u, -0.105 * b.v, -b.v)
  if (section.hole) {
    // Banked entrance redirects the incoming velocity, retaining lateral drift.
    vel.set(
      section.direction * (1.34 * b.v) + 0.55 * b.u,
      vel.y,
      -0.35 * b.v + section.direction * 0.45 * b.u,
    )
  }
  b.free = { section, pos: new Vector3(b.x, radius, section.offset), vel }
  b.s = section.start
}

function contact(body, n, penetration, restitution, other) {
  if (penetration <= 0) return
  const share = other ? 0.5 : 1
  body.pos.addScaledVector(n, penetration * share)
  const impact = Math.min(0, relative.dot(n)) * (1 + restitution) * share
  body.vel.addScaledVector(n, -impact)
  if (other) {
    other.pos.addScaledVector(n, -penetration * share)
    other.vel.addScaledVector(n, impact)
  }
}
function wall(body, r, limit, outside = false) {
  const sign = outside ? 1 : -1
  const overlap = radius - sign * (r - limit)
  if (overlap <= 0) return
  const { pos, vel } = body
  normal.set(pos.x, 0, pos.z).normalize().multiplyScalar(sign)
  relative.copy(vel)
  contact(body, normal, overlap, 0.65)
}

function cone(body, f, dt) {
  const { pos, vel } = body
  const r = Math.hypot(pos.x, pos.z)
  const slope = f.depth / (f.rim - f.hole)
  // Closest point on the sloping wall, including the rounded contact at the drain.
  const projected = (r + slope * (pos.y + f.depth + slope * f.hole)) / (1 + slope * slope)
  const at = Math.min(f.rim, Math.max(f.hole, projected))
  point.set(pos.x, 0, pos.z).normalize().multiplyScalar(at)
  point.y = (at - f.rim) * slope
  normal.subVectors(pos, point)
  const gap = normal.length()
  if (gap < radius) {
    relative.copy(vel)
    contact(body, normal.normalize(), radius - gap, 0.08)
    vel.multiplyScalar(Math.exp(-0.205 * dt))
  }
  if (pos.y < -f.depth) wall(body, r, f.hole)
  else wall(body, r, f.rim)
}

// Nearest point on the rotating solid sector, in the same angular frame as the mesh.
function diskContact(body, disk, time, dt) {
  const { pos, vel, section } = body
  const top = section.start - disk.s
  if (pos.y > top + radius || pos.y < top - thickness - radius) return
  const r = Math.hypot(pos.x, pos.z)
  const turn = (2 * Math.PI) / 3
  const a = Math.atan2(pos.x, pos.z)
  const angle = a - disk.phase - time * disk.speed
  const delta = angle - turn * Math.round(angle / turn)
  const diff = Math.max(0, slot / 2 - Math.abs(delta)) * (delta < 0 ? -1 : 1)
  const length = Math.max(inner, Math.min(outer, r * Math.cos(diff)))
  point.set(
    Math.sin(a + diff) * length,
    Math.max(top - thickness, Math.min(top, pos.y)),
    Math.cos(a + diff) * length,
  )
  normal.subVectors(pos, point)
  const gap = normal.length()
  if (gap >= radius) return
  relative.set(vel.x - disk.speed * point.z, vel.y, vel.z + disk.speed * point.x)
  contact(body, normal.normalize(), radius - gap, 0.23)
  if (normal.y > 0.8) {
    vel.x -= (relative.x * 0.42 + vel.x * 0.62) * dt
    vel.z -= (relative.z * 0.42 + vel.z * 0.62) * dt
  }
}

function updateBody(b, dt, time) {
  const body = b.free
  const { section: f, pos, vel } = body
  const height = f.hole ? f.depth + f.fall : f.landing - f.start
  if (f.hole) cone(body, f, dt)
  else {
    wall(body, Math.hypot(pos.x, pos.z), outer)
    if (pos.y > -10.2) wall(body, Math.hypot(pos.x, pos.z), inner, true)
    for (const disk of f.disks) diskContact(body, disk, time, dt)
  }
  // The receiving ramp underneath carries the residual velocity onto the road.
  const floor = -height + pos.z * 0.105
  if (pos.y < floor + radius) {
    relative.copy(vel)
    contact(body, up, floor + radius - pos.y, 0.08)
    vel.z -= (12 + vel.z) * dt * 4
    vel.x *= 1 - 2 * dt
    if (pos.z <= 0) {
      b.s = f.landing - pos.z
      b.x = pos.x
      b.u = vel.x
      b.v = -vel.z
      b.free = null
      return
    }
  }
  // Ranking follows elevation. It never feeds back into the body's motion.
  b.s = f.start + (f.landing - f.start) * Math.min(0.999, Math.max(0, (radius - pos.y) / height))
}
export function simulateFree(group, time, step) {
  const dt = step / 2
  for (let k = 0; k < 2; k++) {
    for (const { free } of group) {
      if (!free) continue
      free.vel.y -= (free.section.hole ? 64 : 34) * dt
      free.pos.addScaledVector(free.vel, dt)
    }
    for (const [i, b] of group.entries()) {
      if (!b.free) continue
      for (let j = 0; j < i; j++) {
        const a = group[j].free
        if (!a || a.section !== b.free.section) continue
        normal.subVectors(b.free.pos, a.pos)
        const d = normal.length()
        if (d >= 2 * radius) continue
        relative.subVectors(b.free.vel, a.vel)
        contact(b.free, normal.normalize(), 2 * radius - d, 0.72, a)
      }
    }
    for (const b of group) if (b.free) updateBody(b, dt, time - (1 - k) * dt)
  }
}
