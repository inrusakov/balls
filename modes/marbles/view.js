import { movingX } from './maps.js'
import { animateFace, release } from './face.js'
import { phases, puddleWidth, puddleLength } from './phases.js'
import * as T from 'three'
import { colorFor, radius } from './race.js'
import { slot, diskOffset, outer as opening, inner, thickness } from './free.js'
import { sky } from './sky.js'

export function view(canvas, map) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(48, 1, 0.1, 220)
  scene.fog = new T.FogExp2(0x672cb2, 0.014)
  scene.add(new T.HemisphereLight(0xffefff, 0x765aff, 1.75))
  const sun = new T.DirectionalLight(0xffedff, 2.1)
  sun.position.set(-5, 9, 3)
  scene.add(sun)
  const purple = new T.DirectionalLight(0x9955ff, 3.8)
  purple.position.set(1, 2, -6)
  scene.add(purple)
  const basic = (color) => new T.MeshBasicMaterial({ color })
  const metal = (color) => new T.MeshPhongMaterial({ color, specular: 0x514075, shininess: 30 })
  const dark = metal(0x211933),
    black = metal(0x0b0817),
    violet = basic(0xae54ff),
    white = basic(0xffe6ff)
  const mesh = (geometry, material, parent = scene) => {
    const m = new T.Mesh(geometry, material)
    parent.add(m)
    return m
  }
  function position(x, s, height, side = Math.sign(x)) {
    const { y, z } = map.path(s)
    const angle = map.tilt(s)
    return new T.Vector3(
      map.center(s) + x + side * map.split(s),
      y + height * Math.cos(angle),
      z + height * Math.sin(angle),
    )
  }
  function texture(w, h, draw) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    return tex
  }
  const road = texture(1024, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    for (const [a, c] of [
      [0, '#994dff'],
      [0.04, '#502289'],
      [0.16, '#211934'],
      [0.5, '#352946'],
      [0.84, '#211934'],
      [0.96, '#502289'],
      [1, '#994dff'],
    ])
      g.addColorStop(a, c)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 90000; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff0c' : '#00000025'
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2)
    }
    ctx.fillStyle = '#090514'
    for (let i = 0; i < w; i += 256) ctx.fillRect(i, 0, 3, h)
    ctx.fillRect(0, 0, w, 4)
    for (const x of [70, 948]) {
      ctx.fillStyle = '#b999ff'
      ctx.fillRect(x, 0, 5, h)
      for (let j = 0; j < h; j += 64) ctx.fillRect(x < 100 ? x - 26 : x + 12, j, 19, 5)
    }
    ctx.strokeStyle = '#cd9bff99'
    ctx.lineWidth = 16
    for (let j = 0; j < 3; j++) {
      ctx.beginPath()
      ctx.moveTo(396, 470 + j * 52)
      ctx.lineTo(512, 412 + j * 52)
      ctx.lineTo(628, 470 + j * 52)
      ctx.stroke()
    }
  })
  const checker = texture(800, 120, (ctx) => {
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#100c1e' : '#f6efff'
        ctx.fillRect(i * 40, j * 40, 40, 40)
      }
  })
  const startEdges = []
  function ribbon(x1, y1, x2, y2, mat, start = -14, end = map.length + 24, tile = 10, lane = 0) {
    const vertices = [],
      uv = [],
      indices = []
    for (let i = 0; i <= Math.ceil((end - start) * 2); i++) {
      const s = Math.min(start + i / 2, end)
      for (const [x, y] of [
        [x1, y1],
        [x2, y2],
      ]) {
        const inner = lane && x * lane < 0
        const scale = inner ? map.divider(s) : 1
        const offset = (lane ? (x + lane) / 2 : x) * map.width(s)
        vertices.push(...position(offset * scale, s, y * scale, lane))
      }
      uv.push(0, (s - start) / tile, 1, (s - start) / tile)
      const n = i * 2
      if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    mat.side = T.DoubleSide
    geo.computeVertexNormals()
    if (start < 0) startEdges.push(geo)
    mesh(geo, mat)
  }
  const surface = new T.MeshPhongMaterial({ map: road, specular: 0x271739 })
  const cyan = basic(0x41fbff),
    gold = basic(0xffbb39)
  for (const s of [1.25, map.length])
    ribbon(-1, 0.018, 1, 0.018, new T.MeshBasicMaterial({ map: checker }), s, s + 1.62, 1.62)
  const halo = new T.MeshBasicMaterial({
    color: 0x942aff,
    transparent: true,
    opacity: 0.32,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  function track(start, end, lane = 0) {
    const strip = (a, h, b, j, mat) => ribbon(a, h, b, j, mat, start, end, 10, lane)
    strip(-1, 0, 1, 0, surface)
    for (const k of [-1, 1]) {
      const glow = lane === 1 ? cyan : violet
      strip(k, -0.1, k, 0.67, dark)
      strip(k, 0.67, k * 1.09, 0.67, black)
      strip(k * 1.09, 0.67, k * 1.09, -0.55, black)
      strip(k * 1.09, -0.55, k * 1.09, -0.43, glow)
      strip(k * 0.999, 0.08, k * 0.999, 0.24, glow)
      strip(k, 0.68, k * 1.04, 0.68, glow)
      strip(k, 0.69, k * 1.015, 0.69, white)
      strip(k * 0.98, 0.03, k * 0.98, 0.91, halo)
    }
  }
  let cursor = -14
  const breaks = [...map.freeSections, ...map.forks.map((start) => ({ start }))].sort(
    (a, b) => a.start - b.start,
  )
  for (const { start, landing } of breaks) {
    if (landing) {
      track(cursor, start)
      cursor = landing
    } else {
      track(cursor, start)
      for (const lane of [-1, 1]) track(start, start + map.forkLength, lane)
      cursor = start + map.forkLength
    }
  }
  track(cursor, map.length + 24)
  const cube = new T.BoxGeometry()
  function box(parent, x, y, z, w, h, d, mat) {
    const m = mesh(cube, mat, parent)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    return m
  }
  const objects = []
  function group(s, x = 0) {
    const g = new T.Group()
    g.position.copy(position(x, s, 0))
    g.userData.s = s
    objects.push(g)
    scene.add(g)
    return g
  }
  for (let s = 12; s < map.length; s += 54) {
    // Leave short connectors between stages unobstructed.
    if (map.sections.some(([a, b]) => s >= a - 10 && s <= b + 10)) continue
    const gate = group(s)

    for (const side of [-1, 1]) {
      const pillar = new T.Group()
      pillar.position.x = side * map.width(s)
      gate.add(pillar)
      pillar.rotation.z = side * 0.29
      box(pillar, 0, 2, 0, 0.68, 5.5, 0.9, black)
      box(pillar, 0, 2.4, 0.46, 0.32, 4, 0.04, violet)
      box(pillar, 0, 2.4, 0.5, 0.1, 4, 0.04, white)
      box(pillar, 0, 2, 0.52, 0.9, 5, 0.02, halo)
    }
    box(gate, 0, 4.52, 0, map.width(s) * 2 - 2.1, 0.55, 0.9, black)
    box(gate, 0, 4.44, 0.46, map.width(s) * 2 - 2.7, 0.14, 0.02, violet)
  }
  const cylinder = new T.CylinderGeometry(1, 1, 1, 28)
  const pink = basic(0xff429f)
  const wheels = map.wheels.map((wheel, index) => {
    const rotor = group(wheel.s)
    rotor.position.y += wheel.height
    const light = (index ? cyan : pink).clone()
    const plate = metal(index ? 0x12618b : 0x922455)
    plate.transparent = light.transparent = true
    const { radius: r, depth, gap } = wheel
    const angle = Math.acos(gap / (2 * r))
    const shape = new T.Shape()
    shape.absarc(0, 0, r, -angle, angle, false)
    shape.closePath()
    const slab = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 })
    slab.translate(0, 0, -depth / 2)
    for (const sign of [-1, 1]) {
      const half = mesh(slab, plate, rotor)
      if (sign < 0) half.rotation.z = Math.PI
      box(half, gap / 2 + 0.1, 0, 0, 0.2, 2 * r * Math.sin(angle), depth + 0.08, light)
      for (let i = -6; i <= 6; i++) {
        const tick = box(half, 0, 0, depth / 2, i % 3 ? 0.45 : 0.95, 0.16, 0.05, light)
        tick.rotation.z = i * 0.19
        tick.translateX(r - 0.8)
      }
    }
    mesh(new T.TorusGeometry(r, 0.16, 8, 96), light, rotor)
    return { wheel, rotor, plate, light }
  })
  for (const start of map.forks) {
    for (const lane of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const s = start + 11 + j * 1.55
        const g = group(s, lane * 2.7)
        for (const k of [-1, 1]) {
          const arrow = box(g, k * 0.9, 0.09, 0, 2.18, 0.08, 0.42, j % 2 ? white : gold)
          arrow.rotation.y = -k * 0.5
        }
      }
    }
  }
  // Receiving decks extend behind the point where normal road motion resumes.
  for (const section of map.freeSections) {
    const deck = group(section.landing)
    deck.rotation.x = -Math.atan(0.105)
    const width = map.width(section.landing)
    const length = section.hole ? 3 : opening
    box(deck, 0, -0.17, length / 2, width * 2, 0.34, length, black)
    for (const side of [-1, 1]) box(deck, side * width, 0, length / 2, 0.12, 0.32, length, violet)
  }
  for (const drop of map.drops) {
    const hub = group(drop.start)
    hub.position.z -= drop.offset
    const shaft = mesh(cylinder, black, hub)
    shaft.scale.set(inner, 10, inner)
    shaft.position.y = -4.5
  }
  for (const drop of map.drops)
    for (const disk of drop.disks) {
      const rotor = group(drop.start)
      rotor.position.z -= drop.offset
      rotor.position.y -= disk.s - drop.start
      rotor.userData.speed = disk.speed
      rotor.userData.phase = disk.phase
      const light = disk.speed > 0 ? pink : cyan
      const outer = 8.9
      const ring = new T.Shape()
      ring.absarc(0, 0, outer, 0, 2 * Math.PI, false)
      const hole = new T.Path()
      hole.absarc(0, 0, opening - 0.01, 0, 2 * Math.PI, true)
      ring.holes.push(hole)
      const band = new T.ExtrudeGeometry(ring, {
        depth: thickness,
        curveSegments: 64,
        bevelEnabled: false,
      })
      mesh(band.rotateX(Math.PI / 2), black, rotor)
      for (const r of [7.36, 8.85]) {
        mesh(new T.TorusGeometry(r, 0.105, 8, 96), light, rotor).rotation.x = Math.PI / 2
      }
      for (let i = 0; i < 36; i++) {
        const mark = box(rotor, 0, 0.03, 0, i % 3 ? 0.18 : 0.38, 0.08, 0.82, i % 3 ? light : white)
        mark.rotation.y = (i * Math.PI) / 18 + 0.38
        mark.position.set(8.1 * Math.sin((i * Math.PI) / 18), 0.03, 8.1 * Math.cos((i * Math.PI) / 18))
      }
      const core = mesh(cylinder, black, rotor)
      core.scale.set(1.42, 1.3, 1.42)
      const cap = mesh(cylinder, light, rotor)
      cap.scale.set(1.45, 0.15, 1.45)
      cap.position.y = 0.6
      // Build solid sectors around the same angular gaps used by the simulation.
      const sector = new T.Shape()
      const a = slot / 2,
        b = (2 * Math.PI) / 3 - a
      for (const [r, from, to] of [
        [opening, a, b],
        [1.35, b, a],
      ]) {
        for (let i = 0; i <= 36; i++) {
          const angle = from + ((to - from) * i) / 36
          const x = r * Math.sin(angle),
            z = r * Math.cos(angle)
          if (i === 0 && r > 2) sector.moveTo(x, z)
          else sector.lineTo(x, z)
        }
      }
      sector.closePath()
      const slab = new T.ExtrudeGeometry(sector, { depth: thickness, bevelEnabled: false })
      slab.rotateX(Math.PI / 2)
      const rim = new T.TubeGeometry(
        new T.CatmullRomCurve3(
          sector
            .getPoints()
            .slice(0, -1)
            .map((p) => new T.Vector3(p.x, 0.02, p.y)),
          true,
        ),
        160,
        0.084,
        6,
        true,
      )
      for (let i = 0; i < 3; i++) {
        const blade = new T.Group()
        rotor.add(blade)
        blade.rotation.y = (i * 2 * Math.PI) / 3
        mesh(slab, disk.speed > 0 ? metal(0x9a2358) : metal(0x146995), blade)
        mesh(rim, light, blade)
        for (let j = 0; j < 4; j++) {
          const stripe = box(blade, 0, 0.03, 0, 0.12, 0.05, 4.7, j % 2 ? light : black)
          stripe.rotation.y = Math.PI / 3 + (j - 1.5) * 0.11
          stripe.translateZ(4.5)
        }
      }
    }

  const spiral = texture(2048, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#651a98')
    g.addColorStop(0.38, '#381666')
    g.addColorStop(0.86, '#1d103c')
    g.addColorStop(1, '#ae30a4')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (let i = -6; i < 18; i++) {
      ctx.strokeStyle = '#a752ce66'
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.moveTo(i * 128, 0)
      ctx.quadraticCurveTo(i * 128 - 40, h * 0.56, i * 128 + 540, h)
      ctx.stroke()
    }
    for (const y of [12, 140, 278, 410, 491]) {
      ctx.fillStyle = '#efa8ff99'
      ctx.fillRect(0, y, w, 2)
      for (let x = 0; x < w; x += 64) ctx.fillRect(x, y, 3, 7)
    }
  })
  for (const f of map.funnels) {
    const bowl = group(f.start)
    bowl.position.z -= f.offset
    const cone = new T.CylinderGeometry(f.rim, f.hole, f.depth, 128, 1, true)
    const wall = mesh(cone, new T.MeshPhongMaterial({ map: spiral, side: T.DoubleSide, shininess: 12 }), bowl)
    wall.position.y = -f.depth / 2
    for (const [r, y, color] of [
      [f.rim, 0, violet],
      [f.rim - 0.2, -0.12, white],
      [f.hole, -f.depth, pink],
      [f.hole, -f.depth - 0.45, violet],
    ]) {
      const ring = mesh(new T.TorusGeometry(r, 0.102, 10, 128), color, bowl)
      ring.rotation.x = Math.PI / 2
      ring.position.y = y
    }
    const skirt = mesh(new T.CylinderGeometry(f.rim, f.rim, 1, 128, 1, true), black, bowl)
    skirt.position.y = -0.52
    const edge = mesh(new T.TorusGeometry(f.rim, 0.08, 8, 128), violet, bowl)
    edge.rotation.x = Math.PI / 2
    edge.position.y = -1
    const tube = mesh(
      new T.CylinderGeometry(f.hole, f.hole, f.fall - 1.6, 64, 1, true),
      new T.MeshBasicMaterial({
        color: 0x9a42ff,
        opacity: 0.18,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      bowl,
    )
    tube.position.y = -f.depth - (f.fall - 1.6) / 2
  }
  const mint = basic(0x54ffbc)
  for (const pad of map.pads) {
    const g = group(pad.s, pad.x)
    g.rotation.x = -Math.atan(0.105)
    // Match the pad's footprint in track coordinates, including the lateral
    // displacement between its leading and trailing edges.
    const half = pad.length / 2
    const slope = (map.center(pad.s + half) - map.center(pad.s - half)) / pad.length
    g.scale.z = Math.hypot(1, 0.105)
    g.updateMatrix()
    g.matrixAutoUpdate = false
    g.matrix.elements[8] = -slope
    box(g, 0, 0.035, 0, pad.width, 0.05, pad.length, black)
    for (const side of [-1, 1]) {
      box(g, side * (pad.width / 2 - 0.06), 0.07, 0, 0.12, 0.04, pad.length, mint)
      for (const z of [-1.4, 0, 1.4])
        box(g, side * 0.65, 0.08, z, 1.6, 0.05, 0.35, mint).rotation.y = -side * 0.58
    }
  }
  for (const o of map.obstacles) {
    const g = group(o.s, o.x)
    if (o.peg) g.rotation.x = map.tilt(o.s)
    const post = mesh(cylinder, dark, g)
    post.scale.set(o.r, 1.45, o.r)
    post.position.y = 0.72
    const accent = o.bumper ? gold : o.travel ? (o.x ? pink : mint) : o.arm ? pink : o.peg ? cyan : violet
    if (o.travel) {
      g.userData.mover = o
      if (o.x === 0) {
        const rail = group(o.s)
        box(rail, 0, 0.03, 0, 10.8, 0.05, 0.42, black)
        box(rail, 0, 0.06, 0, 10.8, 0.02, 0.1, mint)
      }
    }
    if (o.travel || o.bumper) {
      const belt = mesh(cylinder, accent, g)
      belt.scale.set(o.r + 0.025, 0.16, o.r + 0.025)
      belt.position.y = 0.35
      const cap = mesh(cylinder, accent, g)
      cap.scale.set(o.r * 0.72, 0.08, o.r * 0.72)
      cap.position.y = 1.48
    }
    const light = mesh(cylinder, accent, g)
    light.scale.set(o.r + 0.02, 0.24, o.r + 0.02)
    light.position.y = 1.3
    if (o.gap) {
      const [a, end] = o.gap
      const color = o.speed > 0 ? pink : cyan
      const blade = new T.Group()
      g.add(blade)
      g.rotation.x = -Math.atan(0.105)
      g.scale.z = Math.hypot(1, 0.105)
      g.userData.blade = blade
      g.userData.speed = o.speed
      const segment = (x, length) => {
        box(blade, x, 0.69, 0, length, 1.24, 2 * o.r, black)
        box(blade, x, 1.32, 0, length, 0.04, 1.8 * o.r, color)
        for (const sign of [-1, 1])
          box(blade, x + sign * (length / 2 - 0.1), 0.7, 0, 0.2, 1.31, 2 * o.r + 0.02, white)
      }
      segment(0, 2 * a)
      for (const sign of [-1, 1]) {
        segment((sign * (end + o.arm)) / 2, o.arm - end)
        box(blade, (sign * (a + end)) / 2, 0.025, 0, end - a, 0.035, 0.12, color)
      }
    } else if (o.arm) {
      box(g, 0, 0.64, 0, o.arm * 2, 0.86, o.r * 2, black)
      box(g, 0, 1.08, 0, o.arm * 2, 0.06, o.r * 1.8, pink)
      g.userData.speed = o.speed
    }
  }
  const rock = new T.DodecahedronGeometry(1, 0)
  const rockMat = metal(0x120c22)
  rockMat.flatShading = true
  for (let i = 0; i < 440; i++) {
    const s = Math.random() * (map.length + 100) - 10
    const g = group(s, (i % 2 ? -1 : 1) * (15 + Math.random() * 48))
    const m = mesh(rock, rockMat, g)
    const size = 0.25 + Math.random() ** 3 * 4
    m.scale.set(size, size * 1.42, size)
    m.rotation.set(Math.random() * 3, Math.random() * 4, 1)
    g.position.y += Math.random() * 18 - 14
    g.userData.rock = true
  }
  const reflection = texture(512, 256, (ctx) => {
    ctx.fillStyle = '#110720'
    ctx.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 512; i += 64) {
      ctx.fillStyle = i % 128 ? '#ffffff' : '#dfaaff'
      ctx.fillRect(i, 48, 48, 22)
      ctx.fillStyle = '#a673ff'
      ctx.fillRect(i, 155, 60, 8)
    }
  })
  reflection.mapping = T.EquirectangularReflectionMapping
  const shadow = texture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#000')
    g.addColorStop(0.42, '#000a')
    g.addColorStop(1, '#0000')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
  const sphere = new T.SphereGeometry(radius, 48, 32)
  const glint = texture(256, 128, (ctx) => {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 256, 128)
    ctx.fillStyle = '#cacaca'
    for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 36, 3, 56)
  })
  const marbles = []
  const labels = document.createElement('div')
  labels.className = 'labels'
  labels.setAttribute('aria-hidden', 'true')
  document.querySelector('#shade').after(labels)
  function addMarble() {
    const color = colorFor(marbles.length)
    const label = document.createElement('div')
    label.style.setProperty('--color', color)
    const stem = document.createElement('i')
    stem.style.background = color
    labels.prepend(stem)
    labels.append(label)
    const ball = mesh(
      sphere,
      new T.MeshPhongMaterial({
        color,
        map: glint,
        envMap: reflection,
        combine: T.AddOperation,
        reflectivity: 0.48,
        shininess: 65,
        specular: 0xffffff,
      }),
    )
    // Reveal only the part hidden behind opaque track geometry.
    const silhouette = mesh(
      sphere,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        depthFunc: T.GreaterDepth,
      }),
      ball,
    )
    silhouette.scale.setScalar(1.01)
    const base = mesh(
      new T.PlaneGeometry(2.6, 2.6),
      new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    )
    base.rotation.x = -Math.PI / 2 - 0.105
    marbles.push({ ball, base, label, stem })
  }
  const sludge = texture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 125)
    g.addColorStop(0, '#59830b')
    g.addColorStop(0.8, '#94d70e')
    g.addColorStop(1, '#daff53')
    ctx.fillStyle = g
    ctx.beginPath()
    for (let i = 0; i < 128; i++) {
      const a = (i * Math.PI) / 64,
        r = 117 + 5 * Math.sin(a * 7) + 4 * Math.cos(a * 11)
      ctx.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r)
    }
    ctx.fill()
    for (let i = 0; i < 28; i++) {
      const a = 2.4 * i,
        r = Math.sqrt(i) * 19
      ctx.fillStyle = i % 2 ? '#eeff96' : '#477a04'
      ctx.beginPath()
      ctx.ellipse(128 + r * Math.cos(a), 128 + r * Math.sin(a), 3 + (i % 7), 3, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  const puddle = mesh(
    new T.PlaneGeometry(2, 2, 1, 16),
    new T.MeshBasicMaterial({ map: sludge, transparent: true, depthWrite: false, side: T.DoubleSide }),
  )
  puddle.frustumCulled = false
  function showPuddle(e, age) {
    puddle.visible = true
    const { position: vertices, uv } = puddle.geometry.attributes
    for (let i = 0; i < vertices.count; i++) {
      const s = e.s + (uv.getY(i) * 2 - 1) * puddleLength
      const x = T.MathUtils.clamp(e.x + (uv.getX(i) * 2 - 1) * puddleWidth, -map.width(s), map.width(s))
      const p = position(x, s, 0.065)
      vertices.setXYZ(i, p.x, p.y, p.z)
    }
    vertices.needsUpdate = true
    puddle.material.opacity = Math.min(1, (3.45 - age) * 3)
  }
  const warning = mesh(new T.RingGeometry(0.93, 1, 64), basic(0xff5132))
  warning.rotation.x = -Math.PI / 2 - 0.105
  const trap = new T.Group()
  scene.add(trap)
  const shoe = new T.Shape()
  shoe.moveTo(-1.15, 0.85)
  shoe.lineTo(-1.15, 0)
  shoe.absarc(0, 0, 1.15, Math.PI, 2 * Math.PI, false)
  shoe.lineTo(1.15, 0.85)
  shoe.lineTo(0.74, 0.85)
  shoe.lineTo(0.74, 0)
  shoe.absarc(0, 0, 0.74, 0, -Math.PI, true)
  shoe.lineTo(-0.74, 0.85)
  shoe.closePath()
  const horseshoe = new T.ExtrudeGeometry(shoe, { depth: 0.94, bevelEnabled: false })
  horseshoe.rotateX(Math.PI / 2)
  mesh(horseshoe, metal(0xe46c0a), trap).position.y = 0.95
  const rim = mesh(horseshoe, gold, trap)
  rim.scale.y = 0.13
  rim.position.y = 1.07
  for (const sign of [-1, 1]) box(trap, sign * 0.945, 0.56, 0.76, 0.43, 1.09, 0.22, white)
  trap.rotation.x = -Math.atan(0.105)
  const shot = document.createElement('div')
  shot.className = 'shot'
  labels.before(shot)
  const mood = document.querySelector('#mood')
  let currentPhase
  function showPhase(race) {
    if (currentPhase !== race.phase) {
      currentPhase = race.phase
      const phase = phases[currentPhase]
      mood.hidden = !phase
      document.body.classList.toggle('has-mood', !!phase)
      document.body.classList.toggle('drunk', currentPhase === 3)
      if (phase) {
        document.body.style.setProperty('--expression', currentPhase * 50 + '%')
        document.body.style.setProperty('--accent', phase.color)
        mood.querySelector('strong').textContent = phase.name
        mood.querySelector('span').textContent = phase.effect
      }
    }
    puddle.visible = warning.visible = trap.visible = false
    shot.hidden = true
    const e = race.event
    if (!e || e.kind === 2) animateFace(race.phase, race.time, -1)
    if (!e) return
    const age = race.time - e.start
    if (e.kind === 2) {
      trap.visible = true
      trap.position.copy(position(e.x, e.s, 0))
      trap.scale.y = T.MathUtils.smoothstep(age, 0, 0.16)
      if (e.hit) trap.scale.y *= T.MathUtils.smoothstep(e.release - race.time, 0, 0.16)
      return
    }
    if (e.target?.time) {
      animateFace(race.phase, race.time, -1)
      return
    }
    const impact = e.target ? marbles[e.target.id].ball.position : position(e.x, e.s, 0.12)
    warning.material.color.setHex(e.kind === 3 ? 0xbaff22 : 0xff5132)
    if (e.kind === 3 && e.hit) {
      showPuddle(e, age)
      animateFace(race.phase, race.time, -1)
      return
    }
    if (!e.target) {
      warning.visible = true
      warning.position.copy(impact)
      warning.scale.setScalar(e.hit ? (4.8 * (age - 0.9)) / 0.6 : 1.55 + Math.sin(age * 15) * 0.3)
    }
    const p = impact.clone().project(camera)
    const u = Math.min(1, (age - release) / (0.9 - release))
    const x = ((p.x + 1) * innerWidth) / 2,
      y = ((1 - p.y) * innerHeight) / 2
    const origin = animateFace(
      race.phase,
      race.time,
      age,
      Math.tanh((x - document.querySelector('#head').getBoundingClientRect().left) / 220),
    )
    if (u < 0) return
    if (!e.origin) e.origin = { x: origin.x, y: origin.y }
    const dx = x - e.origin.x,
      dy = y - e.origin.y
    shot.hidden = false
    shot.classList.toggle('gift', !!e.target)
    shot.style.opacity = Math.min(1, (1.5 - age) / 0.6)
    shot.style.transform = `translate(${x - dx * (1 - u)}px,${y - dy * (1 - u) - 55 * Math.sin(u * Math.PI)}px) rotate(${Math.atan2(dy, dx)}rad) scale(${e.hit ? 1 + (age - 0.9) * 3 : 0.5 + u * 0.5})`
  }
  let dock = 0,
    ui = 1,
    mobile
  function resize() {
    const w = innerWidth,
      h = innerHeight
    const style = getComputedStyle(document.body)
    ui = Number(style.getPropertyValue('--screen-scale')) || 1
    dock = parseFloat(style.getPropertyValue('--dock')) * ui || 0
    mobile = w <= 720 || (w <= 780 && !!document.getElementById('actions'))
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, Math.sqrt(3000000 / (w * h))))
    renderer.setSize(w, h, false)
    sky(document.querySelector('#sky'), w, h)
  }
  resize()
  const target = new T.Vector3()
  let sideSpace = 0,
    focus = 0,
    distance = 0,
    lastTime = 0
  let fall = 0,
    swirl = 0
  function frameGroup(active, time) {
    const w = innerWidth,
      h = innerHeight
    const left = mobile || dock ? 0 : 245 + w * 0.03
    const head = document.querySelector('#head').getBoundingClientRect()
    const reserve = head.left > w * 0.68 && head.bottom > h * 0.26 ? Math.min(w * 0.23, w - head.left + 8) : 0
    sideSpace += (reserve - sideSpace) * (time === 0 ? 1 : 1 - Math.exp(-4 * Math.max(0, time - lastTime)))
    const bottom = mobile
      ? h * (document.getElementById('actions')?.hidden === false ? 0.34 : 0.29) + 8
      : dock
    const top = Math.min(h * 0.25, mobile ? 106 : dock ? 58 * ui : 124)
    const focal = h / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))
    const bounds = new T.Box3()
    for (const b of active) bounds.expandByPoint(marbles[b.id].ball.position)
    const dt = Math.max(0, time - lastTime)
    lastTime = time
    const center = bounds.getCenter(new T.Vector3())
    focus = active.reduce((sum, b) => sum + b.s, 0) / active.length
    const near = (a, b, margin = 14) =>
      T.MathUtils.smoothstep(focus, a - margin, a) * (1 - T.MathUtils.smoothstep(focus, b, b + margin))
    const loop = Math.max(...map.forks.map((start) => near(start + 17, start + 72)))
    const section = active.find((b) => b.free)?.free.section
    const badge = document.querySelector('#section')
    const label = section ? (section.hole ? 'Воронка' : 'Двойные диски') : ''
    const gates = near(map.wheels[0].s - 10, map.wheels[0].s + 1, 17)
    const bars = near(map.bigBars[0].s - 9, map.bigBars[0].s + 5)
    const stage = map.stages.find(({ start, end }) => near(start, end) > 0.5)
    const name = stage?.name ?? (bars > 0.5 ? 'Планка с прорезями' : gates > 0.5 ? 'Крутилка' : label)
    if (badge.textContent !== name) badge.textContent = name
    const drop = section?.disks
      ? section
      : map.drops.find((d) => focus > d.start - 29 && focus < d.landing + 25)
    const f = section?.hole
      ? section
      : map.funnels.find((f) => focus > f.start - 22 && focus < f.landing + 22)
    const blend = time === 0 ? 1 : 1 - Math.exp(-4 * dt)
    fall += ((section?.disks ? 1 : drop ? near(drop.start - 10, drop.landing + 6, 19) : 0) - fall) * blend
    swirl += ((section?.hole ? 1 : f ? near(f.start, f.landing, 22) : 0) - swirl) * blend
    if (drop) {
      const hub = position(0, drop.start + 9, 0)
      hub.z -= diskOffset / 2
      center.lerp(hub, fall * 0.55)
    }
    const board = near(map.plinko.start, map.plinko.end, 32)
    const eye = new T.Vector3(
      loop * 0.88 + gates * 0.72 + fall + Math.sin(board * 2.94),
      0.8 - gates * 0.28 + 0.2 * swirl - 0.44 * loop - 0.08 * fall - 0.5 * board,
      0.6 * Math.cos(board * Math.PI) - 0.4 * bars - 0.34 * swirl - 0.55 * fall - 0.35 * board,
    ).normalize()
    const right = new T.Vector3(eye.z, 0, -eye.x).normalize()
    const up = new T.Vector3().crossVectors(eye, right)
    // Fit each sphere at its own depth, leaving room for the scoreboard and names.
    let fit = 18 + loop * 21 + fall * Math.max(16, (23 * focal) / (w - left) - 18) + board * 7
    if (f && swirl > 0) {
      const hub = position(0, f.start, 0)
      hub.z -= f.offset
      hub.y -= f.depth * 0.6
      center.lerp(hub, swirl * 0.85)
      fit = Math.max(fit, (swirl * 27 * focal) / Math.min(w - left, h - top - bottom))
    }
    fit += bars * 8
    if (gates) {
      center.lerp(position(0, map.wheels[0].s, 4), gates * 0.85)
      fit += gates * Math.max(14, (31 * focal) / (w - left) - 18)
    }
    target.lerp(center, time === 0 ? 1 : 1 - Math.exp(-7 * dt))
    for (const b of active) {
      const offset = marbles[b.id].ball.position.clone().sub(target)
      const depth = eye.dot(offset)
      const horizontal =
        ((Math.abs(right.dot(offset)) + 1) * 2 * focal) / Math.max(1, w - left - sideSpace - 56)
      const vertical = ((Math.abs(up.dot(offset)) + 1) * 2 * focal) / Math.max(1, h - top - bottom - 44)
      fit = Math.max(fit, depth + Math.max(horizontal, vertical))
    }
    distance = time === 0 ? fit : Math.max(fit, fit + (distance - fit) * Math.exp(-2 * dt))
    camera.position.copy(eye).multiplyScalar(distance).add(target)
    camera.lookAt(target)
    camera.far = Math.max(220, 3 * distance)
    scene.fog.density = Math.min(0.014, 0.48 / distance)
    camera.setViewOffset(w, h, (sideSpace - left) / 2, (bottom - top) / 2, w, h)
  }
  function draw(race, playing) {
    const active = race.balls.filter((b) => !b.time)
    if (marbles.length < race.balls.length) {
      while (marbles.length < race.balls.length) addMarble()
      // Extend the straight launch area to accommodate every new row.
      const start = Math.min(-14, -Math.ceil(marbles.length / 6) * 1.6 - 4)
      for (const geo of startEdges) {
        for (const i of [0, 1]) {
          const xyz = geo.attributes.position
          xyz.setY(i, xyz.getY(i) - 0.105 * (xyz.getZ(i) + start))
          xyz.setZ(i, -start)
          geo.attributes.uv.setY(i, (start + 14) / 10)
        }
        geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true
        geo.computeBoundingSphere()
      }
    }
    marbles.forEach(({ ball, base, label, stem }, i) => {
      const b = race.balls[i]
      base.visible = ball.visible = !!b && !b.time
      stem.hidden = label.hidden = !ball.visible || !b.name
      if (!ball.visible) return
      if (label.textContent !== b.name) label.textContent = b.name
      if (b.free) {
        const { section, pos } = b.free
        const world = position(0, section.start, 0).add(pos)
        world.z -= section.offset
        const delta = world.clone().sub(ball.position)
        const axis = new T.Vector3(delta.z, 0, -delta.x)
        const travel = axis.length()
        if (travel > 0 && travel < 4) ball.rotateOnWorldAxis(axis.normalize(), travel / radius)
        ball.position.copy(world)
        base.visible = false
      } else {
        ball.position.copy(position(b.x, b.s, radius))
        ball.rotation.set(-b.s / radius, 0, 0)
        base.position.copy(position(b.x, b.s, 0.035))
        base.rotation.set(-Math.PI / 2 + (map.tilt(b.s) || -0.105), 0, 0)
        base.visible = true
      }
      const boosted = b.boost > race.time
      ball.material.emissive.setHex(
        b.slow ? 0x668d11 : boosted ? 0x16b881 : b.stun > race.time ? 0xff3d00 : 0,
      )
      label.classList.toggle('boosted', boosted)
      label.classList.toggle('slowed', !!b.slow)
      label.classList.toggle('caught', race.event?.kind === 2 && race.event.hit && race.event.target === b)
    })
    if (playing) {
      if (active.length) frameGroup(active, race.time)
    } else {
      const aspect = innerWidth / innerHeight
      const zoom = mobile
        ? Math.max(1, (race.balls.length > 4 ? 1.12 : 0.84) / aspect)
        : Math.max(1, 1.44 / aspect)
      const s = -0.8 * Math.floor((race.balls.length - 1) / 6)
      const scale = zoom - s * 0.16
      camera.position.copy(position(4 * scale, s - 10 * scale, 5.7 * scale))
      camera.lookAt(position(0, s, 0.55))
      scene.fog.density = Math.min(0.014, 0.04 / scale)
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        innerWidth * (mobile ? 0 : -0.15),
        innerHeight * (mobile ? (race.balls.length > 6 ? 0.215 : 0.18) : -0.065),
        innerWidth,
        innerHeight,
      )
    }
    const special = playing && map.sections.some(([a, b]) => focus > a - 13 && focus < b + 13)
    for (const g of objects) {
      const delta = g.userData.s - (playing ? focus : 0)
      g.visible = !g.userData.rock || (delta > -26 && delta < 120)
      if (
        g.userData.rock &&
        (special ||
          Math.abs(g.position.x - camera.position.x) < 10 ||
          (!playing && (g.position.y > -3 || delta > 36)))
      )
        g.visible = false
      const mover = g.userData.mover
      if (mover) g.position.x = map.center(mover.s) + movingX(mover, race.time)
      if (g.userData.speed) {
        const rotor = g.userData.blade || g
        rotor.rotation.y = race.time * g.userData.speed + (g.userData.phase || 0)
      }
    }
    for (const { wheel, rotor, plate, light } of wheels) {
      rotor.rotation.z = wheel.speed * race.time + wheel.phase
      const ahead = active.some((b) => b.s > wheel.s)
      for (const material of [plate, light]) {
        material.depthWrite = !ahead
        material.opacity = ahead ? (material === plate ? 0.12 : 0.34) : 1
      }
    }
    camera.updateMatrixWorld()
    showPhase(race)
    renderer.render(scene, camera)
    placeLabels(active)
  }
  function placeLabels(active) {
    const points = []
    for (const b of active) {
      const { ball, label, stem } = marbles[b.id]
      if (label.hidden) continue
      const p = ball.position.clone().applyMatrix4(camera.matrixWorldInverse)
      const size = (radius * camera.projectionMatrix.elements[5] * innerHeight) / (-2 * p.z)
      p.applyMatrix4(camera.projectionMatrix)
      const x = ((p.x + 1) * innerWidth) / 2
      const y = ((1 - p.y) * innerHeight) / 2
      points.push({ label, stem, x, y, size, width: label.offsetWidth })
    }
    points.sort((a, b) => a.y - b.y)
    const blocked = points.map(({ x, y, size }) => ({
      left: x - size,
      right: x + size,
      top: y - size,
      bottom: y + size,
    }))
    const limit = mobile || dock ? 4 : innerWidth * 0.03 + 250
    if (document.body.classList.contains('running'))
      blocked.push(document.querySelector('#head').getBoundingClientRect())
    for (const { label, stem, x, y, size, width } of points) {
      const preferred = x - width / 2
      const anchor = y - size - 10 * ui
      let left = preferred,
        bottom = anchor,
        best = Infinity
      // Search above the marble, moving sideways when a nearby name or ball is in the way.
      for (let lift = 0; lift < best && anchor - lift >= 24 * ui; lift += 26 * ui) {
        const row = anchor - lift
        const occupied = blocked.filter((r) => r.bottom > row - 25 * ui && r.top < row + 3)
        occupied.sort((a, b) => a.left - b.left)
        let start = limit
        for (let i = 0; i <= occupied.length; i++) {
          const end = (occupied[i]?.left ?? innerWidth) - 4 - width
          if (start <= end) {
            const candidate = T.MathUtils.clamp(preferred, start, end)
            const cost = Math.hypot(candidate - preferred, lift)
            if (cost < best) {
              best = cost
              left = candidate
              bottom = row
            }
          }
          if (i < occupied.length) start = Math.max(start, occupied[i].right + 4)
        }
      }
      blocked.push({ left, right: left + width, top: bottom - 22 * ui, bottom })
      label.style.transform = `translate(${Math.round(left)}px,${Math.round(bottom) - 22 * ui}px)`
      const dx = x - left - width / 2,
        dy = y - bottom
      stem.style.height = Math.max(2, Math.hypot(dx, dy) - size - 2) + 'px'
      stem.style.transform = `translate(${left + width / 2}px,${bottom}px) rotate(${-Math.atan2(dx, dy)}rad)`
    }
  }
  draw.resize = resize
  draw.dispose = () => {
    labels.remove()
    shot.remove()
    scene.traverse((m) => {
      if (!m.isMesh) return
      m.geometry.dispose()
      m.material.map?.dispose()
      m.material.envMap?.dispose()
      m.material.dispose()
    })
    renderer.dispose()
  }
  return draw
}
