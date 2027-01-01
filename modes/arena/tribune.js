import * as T from 'three'
import { group, box, oval, tube, spike, bake, fighter, dark, gold } from './models.js'
import { commands, zoneRadius } from './combat.js'

export function court(scene, radius) {
  const stage = group(scene, 0, 0, -radius - 1.6)
  const red = 0x9d1122,
    flame = 0xff6623
  for (let i = 0; i < 3; i++) {
    box(stage, 0x514041, 0, 0.26 + i * 0.52, -0.65 * i, 7.6, 0.52, 3.8)
    box(stage, gold, 0, 0.49 + i * 0.52, 1.9 - 0.65 * i, 7.6, 0.06, 0.05)
  }
  box(stage, dark, 0, 1.88, -0.25, 2.1, 0.69, 1.52)
  box(stage, red, 0, 2.24, -0.25, 1.86, 0.19, 1.25)
  box(stage, dark, 0, 3, -0.89, 2.13, 3, 0.33)
  box(stage, red, 0, 3.13, -0.68, 1.78, 2.55, 0.14)
  for (let i = -3; i <= 3; i++) {
    spike(stage, gold, i * 0.31, 4.52 - 0.12 * Math.abs(i), -0.87, 0.19, 1, 0.21)
  }
  for (const k of [-1, 1]) {
    box(stage, gold, k, 3, -0.7, 0.12, 2.98, 0.11)
    box(stage, gold, k * 0.86, 2.45, -0.08, 0.24, 0.68, 1.26)
    oval(stage, gold, k * 0.86, 2.78, 0.53, 0.2, 0.2, 0.2)
    tube(stage, dark, k * 2.7, 2.12, -0.33, 0.16, 1.28, 0.26)
    tube(stage, gold, k * 2.7, 2.79, -0.33, 0.43, 0.36, 0.19)
    for (let j = -1; j <= 1; j++)
      spike(
        stage,
        j ? flame : 0xffcb37,
        k * 2.7 + j * 0.17,
        3.09,
        -0.33,
        0.19,
        j ? 0.7 : 1.23,
        0.22,
        0,
        0,
        -j * 0.3,
      )
  }
  bake(stage)
  const emperor = fighter(stage, { id: 34, weapon: { type: 'thrust' } })
  const { root, hips, body, head, limbs, shield, blade, spear, spare } = emperor
  for (const prop of [shield, blade, spear, spare]) prop.visible = false
  root.scale.setScalar(1.48)
  hips.position.set(0, 2.52, -0.12)
  const cloak = group(body)
  box(cloak, red, 0, 0.09, -0.28, 1.03, 1.34, 0.09)
  for (const k of [-1, 1]) {
    spike(cloak, gold, k * 0.51, 0.69, 0, 0.115, 0.49, 0.15, 0, 0, -k * 0.82)
    spike(head, dark, k * 0.405, 0.34, 0, 0.115, 0.62, 0.11, 0, 0, -k * 0.44)
    oval(head, flame, k * 0.094, 0.071, 0.302, 0.058, 0.027, 0.02)
  }
  bake(cloak)
  bake(head)
  for (const l of limbs) {
    l.thigh.rotation.x = -1.52
    l.shin.rotation.x = 1.56
    l.arm.rotation.x = -0.53
    l.elbow.rotation.x = -0.99
  }
  const warning = group(scene)
  function ring(inner, outer, color, opacity) {
    const mesh = new T.Mesh(
      new T.RingGeometry(inner, outer, 96),
      new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide }),
    )
    mesh.rotation.x = -Math.PI / 2
    warning.add(mesh)
    return mesh
  }
  const fill = ring(0, zoneRadius, 0xff1800, 0.28)
  ring(zoneRadius - 0.09, zoneRadius, 0xff2914, 1)
  const timer = ring(zoneRadius - 0.065, zoneRadius, 0xffed86, 1)
  const arrows = group(scene)
  for (let i = 0; i < 45; i++) {
    const a = i * 2.39996,
      d = zoneRadius * Math.sqrt(i / 45),
      x = d * Math.cos(a),
      z = d * Math.sin(a)
    tube(arrows, dark, x, 0.61, z - 0.15, 0.032, 1.37, 0.032, -0.26)
    box(arrows, red, x, 1.17, z - 0.3, 0.115, 0.28, 0.089, -0.26)
    box(arrows, gold, x, 1.21, z - 0.31, 0.122, 0.054, 0.096, -0.26)
  }
  bake(arrows)
  return (r) => {
    const t = r.time
    const cue = commands.find((at) => t >= at - 2 && t <= at + 3.4)
    const u = t - cue
    const lift = cue ? T.MathUtils.smoothstep(u, -1, 0) * (1 - T.MathUtils.smoothstep(u, 0.45, 1.1)) : 0
    limbs[0].arm.rotation.x = -0.53 - 2.51 * lift
    limbs[0].arm.rotation.z = -0.42 * lift
    limbs[0].elbow.rotation.x = -0.99 + 0.84 * lift
    body.rotation.x = 0.06 + 0.03 * Math.sin(t * 2) - 0.14 * lift
    head.rotation.y = 0.27 * Math.sin(t * 0.68)
    const v = r.volleys.at(-1)
    warning.visible = arrows.visible = false
    if (v && !v.kind) {
      const remaining = v.end - t
      warning.visible = !v.done
      warning.position.set(v.x, 0.03, v.z)
      fill.material.opacity = 0.29 + Math.sin(remaining * 14) * 0.09
      timer.scale.setScalar(Math.max(0, remaining / 3))
      arrows.visible = remaining < 0.57 && remaining > -2.25
      const y = Math.max(0, remaining) * 19 - Math.max(0, -remaining - 1.8) * 3.2
      arrows.position.set(v.x, y, v.z - y * 0.27)
    }
    return !!cue
  }
}
