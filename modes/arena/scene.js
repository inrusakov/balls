import { follow } from './field.js'
import { court } from './tribune.js'
import * as T from 'three'
import { armament, bake, box, part, group, oval, tube, fighter, gold, steel, dark } from './models.js'
import { hue } from './combat.js'

const tau = Math.PI * 2
const tint = (id) => 'hsl(' + hue(id) + ' 95% 63%)'
const floorSize = 1024
function stoneFloor(f) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = floorSize
  const c = canvas.getContext('2d')
  const g = c.createRadialGradient(512, 512, 50, 512, 512, 515)
  g.addColorStop(0, '#d9e8ef')
  g.addColorStop(0.82, '#acc5d5')
  g.addColorStop(1, '#768fa5')
  c.fillStyle = g
  c.fillRect(0, 0, 1024, 1024)
  // Soft stone mottling stays stable as the camera zooms.
  for (let i = 0; i < 460; i++) {
    const x = Math.random() * floorSize, y = Math.random() * floorSize
    const radius = 12 + Math.random() * 48
    const patch = c.createRadialGradient(x, y, 0, x, y, radius)
    patch.addColorStop(0, i % 2 ? '#263f5910' : '#f8fdff24')
    patch.addColorStop(1, i % 2 ? '#263f5900' : '#f8fdff00')
    c.fillStyle = patch
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  c.strokeStyle = '#38567284'
  const kx = 512 / f.x,
    kz = 512 / f.z
  for (const inset of [0.23, 0.38]) {
    c.beginPath()
    c.roundRect(inset * kx, inset * kz, 1024 - 2 * inset * kx, 1024 - 2 * inset * kz, {
      x: (f.corner - inset) * kx,
      y: (f.corner - inset) * kz,
    })
    c.lineWidth = inset === 0.23 ? 6 : 2
    c.stroke()
  }
  c.save()
  const scale = 512 / Math.max(f.x, f.z)
  c.translate(512, 512)
  c.scale(kx / scale, kz / scale)
  c.translate(-512, -512)
  for (const r of [90, 100, 124]) {
    c.beginPath()
    c.arc(512, 512, r, 0, tau)
    c.lineWidth = 4
    c.stroke()
  }
  for (let i = 0; i < 32; i++) {
    c.save()
    c.translate(512, 512)
    c.rotate((i * tau) / 32)
    c.fillStyle = '#f6fcffad'
    c.fillRect(106, -2, 14, 4)
    if (i % 4 === 0) {
      c.beginPath()
      c.moveTo(61, 0)
      c.lineTo(0, 153)
      c.lineTo(-18, 83)
      c.stroke()
    }
    c.restore()
  }
  c.restore()
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
function contour(f, offset = 0) {
  const shape = new T.Shape()
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const x = (i === 0 || i === 3 ? 1 : -1) * (f.x - f.corner)
    const z = (i < 2 ? 1 : -1) * (f.z - f.corner)
    shape.absarc(x, z, f.corner + offset, a, a + Math.PI / 2, false)
  }
  shape.closePath()
  return shape
}
function buildSite(scene, f, texture) {
  const r = f.z
  const g = group(scene),
    concrete = 0x817872,
    yellow = 0xf5a523,
    rust = 0x8e3721
  box(g, 0x56352e, 0, -0.7, 0, 130, 0.4, 130)
  // Keep the stone cool under the warm rim light on the fighters.
  const mat = new T.MeshBasicMaterial({ map: texture })
  const geometry = new T.ShapeGeometry(contour(f), 12)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / (2 * f.x), 0.5 + position.getY(i) / (2 * f.z))
  const floor = new T.Mesh(geometry, mat)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.002
  scene.add(floor)
  const boundary = contour(f, 0.26)
  const count = 4 * Math.ceil(boundary.getLength() / 3)
  // Adjacent segments share both edge vertices, even around the corners.
  const points = boundary.getSpacedPoints(count)
  const normals = points.map((p) =>
    new T.Vector2(
      p.x - T.MathUtils.clamp(p.x, f.corner - f.x, f.x - f.corner),
      p.y - T.MathUtils.clamp(p.y, f.corner - f.z, f.z - f.corner),
    ).normalize(),
  )
  function edge(i, offset) {
    const p = points[i].clone().addScaledVector(normals[i], offset)
    p.y = -p.y
    return p
  }
  function strip(i, color, y, height, inside, outside) {
    const shape = new T.Shape([edge(i, inside), edge(i + 1, inside), edge(i + 1, outside), edge(i, outside)])
    const geo = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
    part(g, geo, color, 0, y, 0, 1, 1, 1, -Math.PI / 2)
  }
  for (let i = 0; i < count; i++) {
    const a = points[i],
      b = points[i + 1]
    const x = (a.x + b.x) / 2,
      z = (a.y + b.y) / 2
    const angle = Math.atan2(a.y - b.y, b.x - a.x)
    const width = a.distanceTo(b)
    const h = z > 0 ? 0.39 : 0.75
    strip(i, 0x515663, -0.5, h + 0.5, -0.27, 0.27)
    strip(i, i % 2 ? 0x191c28 : 0xc98a30, h, 0.085, -0.285, 0.285)
    if (i % 4 === 0) {
      tube(g, 0x553535, x, h + 0.13, z, 0.068, 0.26, 0.068)
      oval(g, 0xffcf5a, x, h + 0.27, z, 0.104, 0.09, 0.104)
    }
    if (z < 0 && Math.abs(x) > 3.8) {
      const X = x + Math.sin(angle) * 0.48,
        Z = z + Math.cos(angle) * 0.48
      box(g, dark, X, 0.65, Z, 0.085, 1.3, 0.085)
      for (const y of [0.65, 1.26]) box(g, 0x553535, X, y, Z, width * 1.35, 0.065, 0.065, 0, angle)
      if (i % 6 === 0) box(g, 0x9e191d, X, 0.87, Z, width, 0.75, 0.12, 0, angle)
    }
  }
  // Multi-storey concrete frames, protruding rebar and timber pallets.
  for (let i = -4; i <= 4; i++) {
    const x = i * 4.4,
      z = -r - 5.3 - Math.cos(i * 6) * 1.5
    const levels = 1 + (Math.abs(i) % 3)
    for (let j = 0; j < levels; j++) {
      box(g, concrete, x, j * 2.35, z, 4.35, 0.27, 4)
      for (const k of [-1, 1])
        for (const l of [-1, 1]) {
          box(g, 0x655454, x + 1.8 * k, j * 2.35 + 1, z + l * 1.72, 0.31, 2.4, 0.31)
          if (j === levels - 1)
            for (const d of [-0.09, 0.09])
              box(g, rust, x + 1.8 * k + d, j * 2.35 + 2.55, z + l * 1.72, 0.034, 0.89, 0.035)
        }
    }
  }
  for (const side of [-1, 1]) {
    const X = side * (f.x + 1.65),
      Z = -r * 0.41,
      H = r * 0.89
    for (const k of [-1, 1])
      for (const l of [-1, 1]) box(g, yellow, X + k * 0.54, H / 2, Z + l * 0.54, 0.131, H, 0.131)
    for (let i = 0; i < H; i++) {
      box(g, yellow, X, i, Z, 1.2, 0.12, 1.2)
      box(g, yellow, X, i + 0.5, Z + 0.54, 0.11, 1.49, 0.12, 0, 0, i % 2 ? 0.81 : -0.81)
    }
    const span = Math.min(f.x * 0.65, 5)
    for (const y of [H, H + 0.61]) box(g, yellow, X - side * span * 0.22, y, Z, span, 0.116, 0.56)
    for (let i = 0; i < span - 0.5; i += 0.57)
      box(
        g,
        yellow,
        X + side * (span * 0.2 - i),
        H + 0.31,
        Z,
        0.1,
        0.84,
        0.14,
        0,
        0,
        i % 1 > 0.5 ? 0.77 : -0.77,
      )
    box(g, dark, X + side * span * 0.19, H, Z, 0.88, 1, 0.84)
    box(g, steel, X, H + 0.3, Z + 0.45, 0.81, 0.9, 0.85)
    box(g, 0x95d3d9, X, H + 0.39, Z + 0.9, 0.67, 0.47, 0.03)
    const hook = X - side * span * 0.57
    box(g, dark, hook, H - 1.08, Z, 0.04, 2.32, 0.04)
    box(g, yellow, hook, H - 2.25, Z, 0.41, 0.42, 0.3)
    for (let i = 0; i < 8; i++) {
      const x = side * (f.x + 1.8 + (i % 3) * 1.75),
        z = 1 + i * 0.84
      for (let k = 0; k < 4; k++)
        box(g, k % 2 ? 0xa35d34 : 0xb9844b, x, k * 0.17, z, 1.5, 0.15, 0.65, 0, i * 0.7)
      if (i % 2) tube(g, rust, x, 0.93, z, 0.28, 0.59, 0.28)
    }
  }
  bake(g)
}
function dispose(root) {
  const materials = new Set()
  root.traverse((m) => {
    if (m.isMesh) {
      m.geometry.dispose()
      materials.add(m.material)
    }
  })
  for (const m of materials) {
    m.map?.dispose()
    m.dispose()
  }
}
function makeShadow(scene, size) {
  const disk = new T.Mesh(
    new T.CircleGeometry(size, 20),
    new T.MeshBasicMaterial({ color: 0x240e1a, transparent: true, opacity: 0.36, depthWrite: false }),
  )
  disk.rotation.x = -Math.PI / 2
  disk.scale.y = 0.68
  scene.add(disk)
  return disk
}
export function createView(canvas, overlay) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 180)
  scene.background = new T.Color(0x451b1a)
  scene.fog = new T.FogExp2(0x733125, 0.006)
  scene.add(new T.HemisphereLight(0xffefd7, 0xb98573, 1.92))
  const sun = new T.DirectionalLight(0xffe6c6, 2.23)
  sun.position.set(-5, 9, 4)
  scene.add(sun)
  const rim = new T.DirectionalLight(0xff603a, 2.7)
  rim.position.set(1, 3, -7)
  scene.add(rim)
  const screen = new T.Vector3(),
    center = new T.Vector3()
  const c = overlay.getContext('2d')
  let race,
    command,
    models,
    ground,
    last = 0,
    view,
    zoom = 0,
    handled = 0,
    parts = [],
    missiles = new Map(),
    spray = []
  function reset(r) {
    if (race) {
      dispose(scene)
      scene.clear()
      scene.add(sun, rim, new T.HemisphereLight(0xffefd7, 0xb98573, 1.92))
    }
    race = r
    parts = []
    spray = []
    handled = 0
    last = 0
    view = undefined
    zoom = 0
    center.set(0, 0, 0)
    missiles.clear()
    ground = stoneFloor(r.field)
    buildSite(scene, r.field, ground)
    command = court(scene, r.field.z)
    models = r.balls.map((b) => ({ ...fighter(scene, b), shadow: makeShadow(scene, 0.67) }))
  }
  function stain(x, z, size) {
    const k = 512 / race.field.x,
      kz = 512 / race.field.z,
      ctx = ground.image.getContext('2d')
    ctx.fillStyle = '#780f18b0'
    ctx.beginPath()
    ctx.ellipse(512 + x * k, 512 + z * kz, size * k, size * kz * 0.7, 0, 0, tau)
    ctx.fill()
    ground.needsUpdate = true
  }
  function impact(e) {
    if (e.dead) {
      const m = models[e.id]
      m.root.updateMatrixWorld(true)
      for (const piece of [...m.pieces].reverse()) {
        scene.attach(piece)
        const a = e.dir + (Math.random() - 0.5) * 2.8,
          speed = 2 + Math.random() * 6
        parts.push({
          piece,
          vx: Math.sin(a) * speed,
          vz: Math.cos(a) * speed,
          vy: 2 + Math.random() * 5,
          spin: Math.random() * 15 - 7,
          age: 0,
        })
      }
      m.root.visible = false
      m.shadow.visible = false
      stain(e.x, e.z, 0.54)
    }
    for (let i = 0; i < (e.dead ? 44 : 9); i++) {
      const a = e.dir + Math.random() * 2.9 - 1.45,
        v = 1 + Math.random() * 4
      spray.push({
        x: e.x,
        y: 1.26,
        z: e.z,
        vx: v * Math.sin(a),
        vz: v * Math.cos(a),
        vy: Math.random() * 3,
        block: e.block && !e.dead,
      })
    }
  }
  function project(x, y, z) {
    screen.set(x, y, z).project(camera)
    return [((screen.x + 1) * canvas.clientWidth) / 2, ((1 - screen.y) * canvas.clientHeight) / 2]
  }
  function render(r) {
    if (race !== r) reset(r)
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      t = r.time,
      dt = Math.min(0.06, t - last)
    if (!w || !h) return
    last = t
    const ratio = Math.min(1.65, devicePixelRatio * (canvas.currentCSSZoom || 1), Math.sqrt(3000000 / (w * h)))
    if (overlay.width !== Math.round(w * ratio) || overlay.height !== Math.round(h * ratio)) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      overlay.width = Math.round(w * ratio)
      overlay.height = Math.round(h * ratio)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.clearRect(0, 0, w, h)
    const living = r.balls.filter((b) => !b.dead)
    const wide = command(r) || t < 5
    view = follow(r.field, w / h, living, wide, view, dt)
    zoom = view.zoom
    center.set(view.x, 0, view.z)
    camera.left = -zoom
    camera.right = zoom
    camera.top = (zoom * h) / w
    camera.bottom = -camera.top
    camera.position.copy(center).add(new T.Vector3(0, 33, 28))
    camera.lookAt(center)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    for (const b of living) {
      const m = models[b.id]
      m.pose(t, !!r.won)
      m.shadow.position.set(b.x + 0.09, 0.018, b.z + 0.08)
    }
    while (handled < r.events.length) impact(r.events[handled++])
    for (const a of parts) {
      if (a.age > 2) continue
      a.age += dt
      const p = a.piece.position
      a.vy -= 17 * dt
      p.x += a.vx * dt
      p.y += a.vy * dt
      p.z += a.vz * dt
      a.piece.rotation.x += dt * a.spin
      a.piece.rotation.z += dt * a.spin * 0.7
      if (p.y < 0.14) {
        p.y = 0.14
        a.vy = Math.abs(a.vy) * 0.28
        a.vx *= 0.78
        a.vz *= 0.78
        a.spin *= 0.7
        if (Math.abs(a.vx) + Math.abs(a.vz) > 0.8) stain(p.x, p.z, 0.115)
      }
      if (a.age < 0.72 && Math.random() < dt * 12) stain(p.x, p.z, 0.046 + Math.random() * 0.086)
    }
    for (const [p, g] of missiles)
      if (p.done) {
        scene.remove(g)
        g.children[0].geometry.dispose()
        missiles.delete(p)
      }
    for (const p of r.shots) {
      if (!missiles.has(p)) missiles.set(p, armament(scene, 'throw'))
      const g = missiles.get(p),
        u = (t - p.start) / (p.end - p.start)
      const length = Math.hypot(p.tx - p.x, p.tz - p.z)
      const axis = new T.Vector3(p.tx - p.x, -0.75 + 4.4 * (1 - 2 * u), p.tz - p.z).normalize()
      g.position.set(p.x + (p.tx - p.x) * u, 1.9 - 0.75 * u + 4.4 * u * (1 - u), p.z + (p.tz - p.z) * u)
      g.position.addScaledVector(axis, -Math.min(1.5, length) * u)
      g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis)
    }
    renderer.render(scene, camera)
    const v = r.volleys.at(-1)
    if (v?.kind && t < v.end + 0.75) {
      c.save()
      const age = t - v.end
      c.lineJoin = 'round'
      c.lineWidth = 2
      c.shadowBlur = 10
      if (v.kind === 1) {
        c.shadowColor = c.strokeStyle = '#75eaff'
        for (const b of r.balls.filter((b) => !b.dead || v.hits.includes(b.id))) {
          const [x, y] = project(b.x, 1, b.z)
          c.beginPath()
          if (age < 0) c.arc(x, y, 12 + 4 * Math.sin(t * 18), 0, tau)
          else {
            c.moveTo(...project(0, 4, -r.field.z))
            for (let i = 1; i <= 16; i++) {
              const u = i / 16
              c.lineTo(
                ...project(
                  b.x * u + Math.sin(i * 12.7 + Math.floor(t * 23)) * 0.5 * (i < 16),
                  4 - 3 * u + Math.sin(u * Math.PI) * 2,
                  -r.field.z * (1 - u) + b.z * u,
                ),
              )
            }
          }
          c.stroke()
        }
      } else {
        c.shadowColor = c.strokeStyle = '#ffae45'
        c.fillStyle = age < 0 ? '#ff7b2244' : '#ffc35c88'
        c.beginPath()
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          c.lineTo(...project(v.strip + (x * v.width) / 2, 0, z * r.field.z))
        c.closePath()
        c.fill()
        c.stroke()
        c.strokeStyle = '#642415'
        for (let j = -1; j <= 1; j++) {
          c.beginPath()
          for (let i = 0; i < Math.min(41, age * 100); i++)
            c.lineTo(
              ...project(
                v.strip + v.width * (j * 0.3 + 0.11 * Math.sin(i * 4 + j)),
                0.04,
                r.field.z * (i / 20 - 1),
              ),
            )
          c.stroke()
        }
      }
      c.restore()
    }
    spray = spray.filter((a) => {
      a.vy -= 15 * dt
      a.x += a.vx * dt
      a.y += a.vy * dt
      a.z += a.vz * dt
      if (a.y < 0) {
        if (!a.block) stain(a.x, a.z, 0.03 + Math.random() * 0.057)
        return false
      }
      const [x, y] = project(a.x, a.y, a.z)
      c.fillStyle = a.block ? '#ffeb8a' : '#a2071c'
      c.beginPath()
      c.arc(x, y, Math.max(1.7, (w / zoom) * 0.032), 0, tau)
      c.fill()
      return true
    })
    const occupied = []
    c.font = 'bold ' + (w < 540 ? 12 : 14) + 'px sans-serif'
    c.textAlign = 'center'
    for (const b of living.sort((a, b) => a.z - b.z)) {
      const [x, y] = project(b.x, 2.42, b.z)
      const width = Math.min(w * 0.32, Math.max(48, c.measureText(b.name).width + 14))
      const left = Math.max(2, Math.min(w - width - 2, x - width / 2))
      let top = Math.max(3, Math.min(h - 27, y - 24))
      for (
        let i = 0;
        i < 5 && occupied.some((o) => o.x < left + width && o.x + o.w > left && Math.abs(o.y - top) < 25);
        i++
      )
        top = top > 29 ? top - 26 : top + 52
      occupied.push({ x: left, w: width, y: top })
      c.strokeStyle = tint(b.id)
      c.beginPath()
      c.moveTo(x, y + 3)
      c.lineTo(left + width / 2, top + 22)
      c.stroke()
      c.fillStyle = '#180f19ec'
      c.beginPath()
      c.roundRect(left, top, width, 23, 6)
      c.fill()
      c.fillStyle = 'white'
      c.fillText(b.name, left + width / 2, top + 14, width - 7)
      c.fillStyle = tint(b.id)
      c.fillRect(left + 3, top + 18, ((width - 6) * b.hp) / 100, 4)
    }
  }
  return render
}
