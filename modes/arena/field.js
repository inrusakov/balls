// Orthographic view: ground depth and height projected onto the vertical screen axis.
export const depth = 33 / Math.hypot(33, 28)
const headroom = 5.65,
  footroom = 0.95,
  sides = 0.95
export function fieldFor(count, aspect) {
  // Keep the playable area comparable on landscape and portrait devices.
  const area = Math.max(42, count * 4.85)
  const a = Math.max(0.42, Math.min(2.4, aspect))
  const b = (a * (headroom + footroom)) / 2 - sides
  const x = Math.max(4.5, Math.min(area / 4.2, (b + Math.sqrt(b * b + 4 * a * depth * area)) / 2))
  const z = area / x
  return { x, z, corner: Math.min(x, z) * 0.39 }
}
export function frameFor(field, aspect) {
  return {
    zoom: Math.max(field.x + sides, aspect * (field.z * depth + (headroom + footroom) / 2)),
    centerZ: (footroom - headroom) / (2 * depth),
  }
}
// A rounded rectangle is the inner box plus a disk at each point.
export function clearance(f, x, z) {
  const dx = Math.abs(x) - f.x + f.corner,
    dz = Math.abs(z) - f.z + f.corner
  return f.corner - Math.hypot(Math.max(0, dx), Math.max(0, dz)) - Math.min(0, Math.max(dx, dz))
}
export function contain(f, b) {
  const dx = Math.sign(b.x) * Math.max(0, Math.abs(b.x) - f.x + f.corner)
  const dz = Math.sign(b.z) * Math.max(0, Math.abs(b.z) - f.z + f.corner)
  const d = Math.hypot(dx, dz)
  if (d > f.corner - 0.55) {
    const shift = 1 - (f.corner - 0.55) / d
    b.x -= dx * shift
    b.z -= dz * shift
  }
}

// Ease toward the action. Expand immediately if a retreat would leave the frame.
export function follow(field, aspect, living, wide, previous, dt) {
  const full = frameFor(field, aspect)
  const xs = living.map((b) => b.x),
    zs = living.map((b) => b.z)
  const left = Math.min(...xs),
    right = Math.max(...xs),
    near = Math.max(...zs),
    far = Math.min(...zs)
  const midX = (left + right) / 2,
    midZ = (near + far) / 2 - 1.18
  const close = Math.max(
    3.55,
    (right - left) / 2 + 1.85,
    aspect * ((depth * (near - far)) / 2 + (aspect > 1.3 ? 2.3 : 2.6)),
  )
  const amount = wide ? 0 : Math.min(1, Math.max(0, (full.zoom - close) / 1.5))
  const mix = (a, b, t) => a + (b - a) * t
  const targetX = amount * midX,
    targetZ = mix(full.centerZ, midZ, amount)
  const goal = mix(full.zoom, Math.min(full.zoom, close), amount)
  const blend = previous?.aspect === aspect ? 1 - Math.exp(-dt * (wide ? 3.5 : 2.25)) : 1
  const x = mix(previous?.x ?? 0, targetX, blend)
  const z = mix(previous?.z ?? 0, targetZ, blend)
  const safe = Math.max(
    right - x + 1.02,
    x - left + 1.02,
    aspect * Math.max((near - z) * depth + 0.52, (z - far) * depth + 2.08),
  )
  return { x, z, aspect, zoom: Math.max(safe, mix(previous?.zoom ?? 0, goal, blend)) }
}
