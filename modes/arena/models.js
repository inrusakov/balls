import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hue } from './combat.js'

export const steel = 0x465063,
  gold = 0xe6a24a,
  dark = 0x231e2b,
  ivory = 0xdce9fa
const metal = new T.MeshStandardMaterial({
  vertexColors: true,
  metalness: 0.28,
  roughness: 0.52,
  flatShading: false,
})
const cube = new T.BoxGeometry(),
  orb = new T.SphereGeometry(1, 16, 10)
const cylinder = new T.CylinderGeometry(1, 1, 1, 20),
  cone = new T.ConeGeometry(1, 1, 10)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
// Bake rigid decorations into one colored mesh per joint.
export function part(parent, geo, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(geo, metal)
  m.userData.tint = color
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.rotation.set(rx, ry, rz)
  parent.add(m)
  return m
}
export const box = (g, ...args) => part(g, cube, ...args)
export const oval = (g, ...args) => part(g, orb, ...args)
export const tube = (g, ...args) => part(g, cylinder, ...args)
export const spike = (g, ...args) => part(g, cone, ...args)
export function bake(g) {
  const geometries = []
  for (const m of [...g.children]) {
    if (!m.isMesh || m.material !== metal || m.userData.tint === undefined) continue
    m.updateMatrix()
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geo.applyMatrix4(m.matrix)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    const tint = new T.Color(m.userData.tint)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geometries.push(geo)
    g.remove(m)
  }
  if (geometries.length) {
    const merged = mergeGeometries(geometries)
    g.add(new T.Mesh(merged, metal))
    for (const geo of geometries) geo.dispose()
  }
  return g
}
export function armament(parent, type) {
  const g = group(parent)
  const staff = type === 'throw' || type === 'jab'
  const blade = type === 'thrust' || type === 'slash'
  const length = staff ? 1.39 : blade ? 0.8 : 0.89
  tube(g, 0x6a3724, 0, staff ? 0.34 : 0.27, 0, 0.043, staff ? 1.94 : 0.97, 0.043)
  for (const y of [-0.16, 0.17, length - 0.13]) tube(g, gold, 0, y, 0, 0.059, 0.067, 0.059)
  if (staff) {
    for (const k of type === 'jab' ? [-1, 0, 1] : [0]) {
      const y = length - Math.abs(k) * 0.09
      tube(g, gold, k * 0.15, y - 0.09, 0, 0.024, 0.23, 0.024)
      spike(g, ivory, k * 0.15, y + 0.1, 0, k ? 0.055 : 0.084, 0.31, 0.06)
    }
    if (type === 'jab') box(g, gold, 0, 1.14, 0, 0.36, 0.065, 0.07)
  } else if (blade) {
    box(g, gold, 0, 0.17, 0, 0.39, 0.066, 0.094)
    box(g, ivory, 0, 0.52, 0, 0.14, 0.67, 0.06)
    box(g, steel, 0, 0.52, 0.034, 0.035, 0.65, 0.012)
    if (type === 'slash') {
      box(g, ivory, 0.046, 0.95, 0, 0.137, 0.3, 0.06, 0, 0, -0.32)
      spike(g, ivory, 0.124, 1.134, 0, 0.07, 0.2, 0.043, 0, 0, -0.46)
    } else spike(g, ivory, 0, 0.946, 0, 0.089, 0.2, 0.043)
  } else if (type === 'smash') {
    box(g, steel, 0, 0.77, 0, 0.33, 0.31, 0.55)
    for (const k of [-1, 1]) box(g, gold, 0, 0.77, k * 0.24, 0.36, 0.34, 0.075)
    spike(g, ivory, 0, 0.99, 0, 0.1, 0.19, 0.1)
  } else if (type === 'chop') {
    for (const k of [-1, 1]) {
      box(g, steel, 0, 0.77, 0.15 * k, 0.15, 0.25, 0.3)
      box(g, ivory, 0, 0.77, 0.31 * k, 0.103, 0.42, 0.1)
      for (const j of [-1, 1])
        spike(g, ivory, 0, 0.77 + 0.24 * j, 0.31 * k, 0.08, 0.14, 0.07, j < 0 ? Math.PI : 0)
    }
  } else {
    oval(g, steel, 0, 0.79, 0, 0.194, 0.2, 0.194)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      spike(g, gold, Math.sin(a) * 0.21, 0.79 + Math.cos(a) * 0.21, 0, 0.059, 0.164, 0.059, 0, 0, -a)
    }
  }
  return bake(g)
}
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (t) => Math.max(0, Math.min(1, t))
const smooth = (t) => t * t * (3 - 2 * t)
const leather = 0x55281c,
  bronze = 0xb57840
const torso = new T.LatheGeometry(
  [
    [0.2, -0.08],
    [0.27, 0.06],
    [0.24, 0.19],
    [0.26, 0.32],
    [0.34, 0.49],
    [0.37, 0.59],
    [0.32, 0.66],
    [0.16, 0.74],
    [0.115, 0.77],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
)
const shoulderCap = new T.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, 1.77)
const strap = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    [
      [-0.395, 0.645, 0.075],
      [-0.275, 0.613, 0.196],
      [0, 0.58, 0.251],
      [0.24, 0.57, 0.214],
      [0.32, 0.638, 0.12],
      [0.295, 0.695, 0],
      [0.255, 0.63, -0.17],
      [0.225, 0.49, -0.19],
    ].map((p) => new T.Vector3(...p)),
  ),
  26,
  0.032,
  8,
  false,
)
export function fighter(scene, b) {
  const root = group(scene),
    id = b.id
  const dye = new T.Color().setHSL(hue(id) / 360, 0.84, 0.49)
  const skin = [0xbe7850, 0xf1ad78, 0x8a4832, 0xd18c60][id % 4]
  const armor = [0x495b78, 0x7d4230, 0x282938, 0x476259, 0x652639, 0x674691][id % 6]
  const size = 0.96 + 0.025 * (id % 5)
  root.scale.set(size, 0.98 + (id % 3) * 0.035, size)
  const hips = group(root, 0, 0.91),
    body = group(hips),
    head = group(body, 0, 0.91)
  part(body, torso, skin, 0, 0, 0, 1, 1, 0.65)
  for (const k of [-1, 1]) {
    oval(body, skin, 0.156 * k, 0.513, 0.122, 0.18, 0.135, 0.127, 0, 0.12 * k)
    for (let i = 0; i < 3; i++)
      oval(body, skin, k * 0.083, 0.37 - i * 0.083, 0.152, 0.087, 0.07, 0.057 - i * 0.009)
  }
  part(body, strap, leather, 0, 0, 0, 1, 1, 1)
  for (const k of [-1, 1]) oval(body, bronze, 0.203 * k, 0.588 - k * 0.018, 0.256, 0.024, 0.024, 0.017)
  tube(body, leather, 0, 0.071, 0, 0.3, 0.151, 0.239)
  for (const y of [0.014, 0.132]) tube(body, bronze, 0, y, 0, 0.304, 0.017, 0.243)
  oval(body, bronze, 0, 0.074, 0.242, 0.126, 0.069, 0.032)
  oval(body, dye, 0, 0.074, 0.275, 0.052, 0.044, 0.014)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(
      body,
      i % 3 ? leather : dye,
      0.298 * Math.sin(a),
      -0.117,
      0.248 * Math.cos(a),
      0.13,
      0.273,
      0.055,
      0.12 * Math.cos(a),
      a,
    )
  }
  tube(body, skin, 0, 0.74, 0, 0.158, 0.22, 0.146)
  const hair = [0x321f19, 0x201818, 0x512916][id % 3]
  oval(head, skin, 0, 0.045, 0, 0.208, 0.253, 0.207)
  oval(head, skin, 0, -0.034, 0.073, 0.178, 0.166, 0.146)
  oval(head, hair, 0, 0.118, -0.048, 0.221, 0.208, 0.202)
  oval(head, hair, 0, -0.114, 0.094, 0.165, 0.099, 0.131)
  oval(head, skin, 0, 0.001, 0.207, 0.036, 0.059, 0.041)
  for (const k of [-1, 1]) {
    oval(head, skin, k * 0.2, 0, 0, 0.036, 0.062, 0.032)
    oval(head, dark, k * 0.078, 0.04, 0.203, 0.033, 0.014, 0.011)
    oval(head, hair, k * 0.082, 0.076, 0.201, 0.062, 0.014, 0.016, 0, 0, k * 0.19)
  }
  if (id % 3 === 0) {
    tube(head, leather, 0, 0.149, 0, 0.227, 0.057, 0.228)
    tube(head, dye, 0, 0.15, 0, 0.23, 0.026, 0.23)
  } else {
    part(head, shoulderCap, armor, 0, 0.106, 0, 0.243, 0.242, 0.249)
    tube(head, bronze, 0, 0.087, 0, 0.268, 0.035, 0.267)
    for (const k of [-1, 1])
      oval(head, armor, k * 0.173, -0.012, 0.133, 0.05, 0.135, 0.082, 0, k * 0.47, -k * 0.19)
    if (id % 3 === 1) {
      for (const k of [-1, 1]) spike(head, gold, k * 0.242, 0.241, 0, 0.095, 0.43, 0.09, 0, 0, -k * 0.72)
    } else {
      oval(head, dye, 0, 0.358, -0.035, 0.068, 0.134, 0.32, 0.22)
      oval(head, bronze, 0, 0.298, -0.028, 0.076, 0.076, 0.226, 0.22)
    }
  }
  bake(head)
  bake(body)
  const limbs = []
  for (const k of [-1, 1]) {
    const thigh = group(hips, k * 0.18, -0.045, 0),
      shin = group(thigh, 0, -0.401)
    oval(thigh, skin, 0, -0.19, 0, 0.144, 0.265, 0.133)
    tube(thigh, dark, 0, -0.108, 0, 0.153, 0.189, 0.154)
    oval(shin, skin, 0, -0.157, 0, 0.111, 0.24, 0.109)
    if (k > 0) oval(shin, armor, 0, -0.119, 0.066, 0.12, 0.199, 0.082)
    for (const y of [-0.08, -0.25]) tube(shin, leather, 0, y, 0.014, 0.118, 0.043, 0.125)
    oval(shin, leather, 0, -0.365, 0.053, 0.125, 0.089, 0.19)
    oval(shin, dark, 0, -0.427, 0.053, 0.126, 0.026, 0.194)
    const shoulder = group(body, k * 0.395, 0.588),
      arm = group(shoulder),
      elbow = group(arm, 0, -0.32),
      hand = group(elbow, 0, -0.338)
    oval(arm, skin, 0, -0.143, 0, 0.139, 0.238, 0.129)
    oval(arm, skin, 0, 0, 0, 0.15, 0.149, 0.153)
    if (k < 0) {
      for (let i = 2; i >= 0; i--) {
        const width = 0.218 - 0.018 * i
        part(arm, shoulderCap, armor, -0.026, 0.039 - 0.086 * i, 0, width, i ? 0.102 : 0.186, width)
        tube(arm, bronze, -0.026, 0.012 - 0.086 * i, 0, width, 0.028, width)
      }
      oval(arm, gold, -0.23, 0.063, 0, 0.018, 0.07, 0.07)
    }
    oval(elbow, skin, 0, -0.13, 0, 0.109, 0.213, 0.106)
    tube(elbow, leather, 0, -0.179, 0, 0.112, 0.202, 0.111)
    for (const y of [-0.089, -0.252]) tube(elbow, bronze, 0, y, 0, 0.119, 0.026, 0.118)
    oval(elbow, skin, 0, -0.335, 0, 0.099, 0.108, 0.106)
    for (const g of [thigh, shin, arm, elbow]) bake(g)
    limbs.push({ thigh, shin, shoulder, arm, elbow, hand })
  }
  const [right, left] = limbs,
    shield = group(left.hand)
  if (id % 2) oval(shield, dye, 0, 0, 0, 0.31, 0.421, 0.08)
  else oval(shield, dye, 0, 0, 0, 0.39, 0.401, 0.077)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    oval(shield, gold, 0.25 * Math.sin(a), 0.34 * Math.cos(a), 0.069, 0.026, 0.026, 0.023)
  }
  box(shield, gold, 0, 0, 0.071, 0.061, 0.745, 0.03)
  oval(shield, gold, 0, 0, 0.083, 0.14, 0.14, 0.092)
  bake(shield)
  const blade = armament(right.hand, b.weapon.type),
    spear = armament(right.hand, 'throw')
  const spare = armament(body, 'throw')
  spare.position.set(-0.04, 0.22, -0.31)
  spare.rotation.z = -0.49
  const pieces = [body, head, shield, blade, ...limbs.flatMap((l) => [l.thigh, l.shin, l.arm, l.elbow])]
  function pose(t, victory) {
    root.position.set(b.x, 0, b.z)
    root.rotation.y = b.yaw
    const walk = clamp(Math.hypot(b.vx, b.vz) * 0.4),
      stride = Math.sin(b.stride) * walk
    const recoil = clamp(1 - (t - b.hurt) / 0.34)
    const a = b.action,
      type = a?.type
    const u = a ? (t - a.start) / a.wind : 0
    const load = smooth(clamp(u / 0.68)),
      strike = smooth(clamp((u - 0.68) / 0.34)),
      recover = 1 - smooth(clamp((u - 1.09) / 0.8))
    const arc = (v, w) => (v * load + (w - v) * strike) * recover
    const lunge = arc(-0.06, 0.23)
    hips.position.set(
      0,
      0.902 - 0.076 * Math.abs(stride) - 0.084 * load * recover + 0.016 * Math.sin(t * 3 + b.phase),
      lunge,
    )
    body.rotation.x = 0.072 + arc(-0.18, 0.32) - recoil * 0.35
    body.rotation.y = arc(0.56, -0.63)
    head.rotation.y = -body.rotation.y * 0.65 + 0.12 * Math.sin(t * 2 + b.phase)
    head.rotation.x = -body.rotation.x * 0.54
    for (const [i, l] of limbs.entries()) {
      const k = i ? 1 : -1
      l.thigh.rotation.x = -0.27 + k * (0.24 + stride * 0.58 + lunge * 0.83)
      l.shin.rotation.x = 0.42 + Math.max(0, stride * k) * 0.63 + 0.26 * load * recover
    }
    left.arm.rotation.x = -0.79 - 0.38 * recoil + 0.23 * strike * recover
    left.elbow.rotation.x = -1.24
    left.hand.rotation.x = -left.arm.rotation.x - left.elbow.rotation.x
    left.shoulder.rotation.y = 0.22
    let pitch = -0.66,
      bend = -1.19,
      yaw = -0.19,
      tip = 0.23
    if (type === 'jab' || type === 'thrust') {
      pitch += arc(0.98, -0.9)
      bend += arc(-0.66, 1.08)
      tip += arc(0.84, 1.05)
      yaw += arc(-0.4, 0.38)
    } else if (type === 'slash' || type === 'swing') {
      pitch += arc(-0.37, -0.58)
      bend += arc(0.24, 0.87)
      yaw += arc(-1.3, 1.09)
      tip += arc(0.21, 1.1)
    } else if (type === 'throw' || type === 'chop' || type === 'smash') {
      pitch += arc(-2.31, -0.94)
      bend += arc(0.34, 1.11)
      tip += type === 'throw' ? arc(0.91, 1.18) : arc(-1.28, 1.39)
      yaw += arc(-0.23, 0.42)
    }
    if (victory) {
      pitch = -2.9
      bend = -0.18
      tip = -0.16
    }
    right.shoulder.rotation.y = yaw
    right.arm.rotation.x = pitch
    right.elbow.rotation.x = bend
    right.hand.rotation.x = tip - pitch - bend - body.rotation.x
    spear.visible = type === 'throw' ? !a.hit : !a && b.spears > 0 && t >= b.spearAt
    spare.visible = b.spears > Number(spear.visible)
    blade.visible = !spear.visible && type !== 'throw'
  }
  return { root, pose, pieces, spear, hips, body, head, limbs, shield, blade, spare }
}
