// Base, shaded planes, sunlit planes, mane, mane highlights.
const coats = [
  ['#f5f1ed', '#a8a6be', '#ffffff', '#b6b4c6', '#fff9ed'],
  ['#a95532', '#602938', '#eb9651', '#221c2a', '#625064'],
  ['#383544', '#191825', '#68657a', '#171522', '#49485b'],
  ['#c96436', '#81312c', '#ffae60', '#703027', '#d97538'],
  ['#d7a262', '#905444', '#ffe1a0', '#30212b', '#64505a'],
  ['#704139', '#402334', '#b56e52', '#201925', '#60414b'],
  ['#9195a5', '#56566e', '#dbe0ef', '#373447', '#89889c'],
  ['#e1ac59', '#a3653d', '#fff1aa', '#f8e2b9', '#fffdf0'],
]
const ink = '#251b2a'
function ellipse(c, x, y, w, h, fill, edge = ink) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
  c.fillStyle = fill
  c.fill()
  if (edge) c.stroke()
}
const paths = new Map()
function paint(c, d, fill, outline = false) {
  if (!paths.has(d)) paths.set(d, new Path2D(d))
  const path = paths.get(d)
  c.fillStyle = fill
  c.fill(path)
  if (outline) c.stroke(path)
}

// Side view, in stride order. Each pose gives knee/hock and fetlock coordinates.
const fore = [
  [33,-26, 47,-15], [28,-21, 35,-5], [18,-20, 17,-5], [9,-21, 0,-7],
  [11,-22, -4,-16], [20,-25, 5,-23], [30,-30, 18,-20], [34,-30, 35,-15],
]
const hind = [
  [-40,-29, -54,-22], [-39,-24, -48,-13], [-34,-20, -32,-9], [-26,-20, -17,-10],
  [-18,-21, -6,-8], [-21,-20, -13,-5], [-28,-20, -28,-5], [-36,-23, -44,-10],
]

export function racehorse(c, id, stride, running, silk) {
  const [coat, shade, sun, mane, glint] = coats[id % coats.length]
  const phase = running ? stride : 0
  const lift = running ? Math.cos(phase * 2) * 1.4 - 1 : 0
  const wave = Math.sin(phase)
  c.save()
  c.lineWidth = 0.9
  c.strokeStyle = ink
  c.lineJoin = 'round'
  c.lineCap = 'round'

  function leg(front, far) {
    const poses = front ? fore : hind
    const frame = ((phase + (far ? 0.85 : 0)) * poses.length / (2 * Math.PI)) % poses.length
    const i = Math.floor(frame)
    const rest = (front ? 17 : -23) + (far ? (front ? 6 : -6) : 0)
    const [x, y, fx, fy] = running
      ? poses[i].map((v, j) => v + (poses[(i + 1) % poses.length][j] - v) * (frame - i))
      : [rest + (front ? 0 : -3), -20, rest, -5]
    const base = far ? shade : coat
    const dark = far ? ink : shade
    function bone(ax, ay, bx, by, wide, narrow) {
      c.save()
      c.translate(ax, ay)
      c.rotate(Math.atan2(ay - by, ax - bx) + Math.PI / 2)
      c.scale(1, Math.hypot(ax - bx, ay - by) / 16)
      c.beginPath()
      c.moveTo(-wide, 0)
      c.quadraticCurveTo(-wide, 6, -narrow, 15)
      c.quadraticCurveTo(0, 19, narrow, 15)
      c.lineTo(wide, 2)
      c.quadraticCurveTo(0, -wide, -wide, 0)
      c.fillStyle = base
      c.fill()
      c.stroke()
      c.fillStyle = dark
      c.beginPath()
      c.moveTo(-wide, 0)
      c.lineTo(0, 6)
      c.lineTo(-narrow, 15)
      c.fill()
      c.restore()
    }
    const root = front ? 15 : -23
    const joint = front ? 12 + (x - 18) * 0.55 : -17 + (x + 26) * 0.52
    bone(root, -39 + lift, joint, -29 + lift, 6.2, 3.8)
    bone(joint, -29 + lift, x, y, 3.4, 1.9)
    bone(x, y, fx, fy, 1.8, 1.15)
    c.save()
    c.translate(fx, fy)
    c.rotate(fy < -7 ? Math.max(-1, Math.min(1.3, (x - fx) / 10)) : 0)
    paint(c, 'M-1.6 -1L1 -1L3 3L0 4Z', (id + Number(front)) % 3 ? dark : '#fff3df', true)
    paint(c, 'M0 2L3 1L5 4L4 5H-0.7Z', ink)
    paint(c, 'M1 2.4L2.7 2L4 3.6Z', '#c4b8af')
    c.restore()
  }

  c.save()
  c.translate(-30, -44 + lift)
  c.rotate(running ? wave * 0.14 : -0.75)
  paint(c, 'M2 3Q-7 -3 -20 2Q-30 6 -42 1Q-38 6 -30 7L-46 6Q-39 13 -25 12L-34 15Q-23 16 -12 10Q-4 5 1 9Z', mane, true)
  paint(c, 'M-1 3Q-15 2 -22 6L-16 5Q-23 9 -34 9Q-22 12 -12 7Z', glint)
  c.restore()
  leg(false, true)
  leg(true, true)
  c.save()
  c.translate(0, lift)
  paint(c, 'M-34 -39Q-31 -53 -17 -49Q-3 -46 8 -51L21 -49Q31 -32 15 -28L8 -29Q-4 -23 -17 -30L-25 -27Q-36 -30 -34 -39Z', coat, true)
  paint(c, 'M-33 -40Q-31 -29 -22 -33L-15 -39Q-16 -32 -8 -31Q7 -28 15 -37L23 -39L17 -29L8 -29Q-5 -23 -17 -30L-25 -27Q-34 -31 -33 -40', shade)
  paint(c, 'M-31 -42Q-26 -51 -17 -47L-21 -45L-20 -44Z', sun)
  c.restore()
  leg(false, false)
  leg(true, false)

  c.translate(0, lift)
  paint(c, 'M-33 -39Q-28 -48 -20 -45Q-13 -44 -15 -36L-22 -29L-29 -31Z', coat)
  paint(c, 'M-30 -41Q-23 -45 -19 -42L-24 -41L-30 -36Z', sun)
  paint(c, 'M-18 -43Q-16 -39 -23 -32L-19 -34L-18 -31Q-12 -35 -18 -43', shade)
  c.save()
  c.translate(13, -43)
  c.rotate(running ? 0.08 * wave : -0.19)
  paint(c, 'M-6 -6Q4 -22 18 -22L25 -15Q17 -10 13 3Q10 14 0 12L-4 8Z', coat, true)
  paint(c, 'M22 -16L13 1Q10 13 -1 11L7 6L9 -2L5 0Z', shade)
  paint(c, 'M2 -9L15 -19L11 -13L2 -5L-1 2Z', sun)
  paint(c, 'M19 -20Q10 -17 4 -11L6 -16Q-2 -8 -13 -10L-7 -13L-20 -14Q-9 -16 -4 -21L-9 -20Q-2 -26 9 -24Q16 -24 19 -20Z', mane, true)
  paint(c, 'M13 -22Q5 -24 -2 -20L2 -21L-8 -15Q-1 -16 6 -20Z M3 -17Q9 -22 14 -21L8 -20Z', glint)
  c.translate(21, -18)
  c.rotate(running ? 0.06 * Math.sin(phase + 1) : 0.15)
  paint(c, 'M-3 -3L-9 -11Q-2 -10 1 -5L4 -11L5 -4Z', coat, true)
  paint(c, 'M-5 -4Q2 -9 9 -2L11 2L21 11Q23 15 18 18L13 17L11 14L3 10Q-6 12 -6 3Z', coat, true)
  paint(c, 'M-5 1Q-2 9 5 6L4 8L15 13L12 14L3 9Q-6 11 -5 1', shade)
  paint(c, 'M5 -4L9 -1L10 3L19 10L16 11L8 3Z', id % 3 ? '#fff6e3' : sun)
  paint(c, 'M14 11L20 10Q23 14 18 17L14 17L12 14Z', '#513b43')
  paint(c, 'M16 12Q18 10 20 12L17 14ZM15 15L21 14L19 15Z', '#150f1a')
  paint(c, 'M1 -0.5Q5 0 9 1Q7 5 4 3Z', ink)
  ellipse(c, 6.4, 1.65, 0.56, 0.56, 'white', null)
  paint(c, 'M-7 -3Q0 -10 10 -3L4 -4L6 -2L-3 -3L-8 2Z', mane, true)
  paint(c, 'M-3 -4L-1 -4L3 7L13 13L12 15L1 8Z', silk, true)
  paint(c, 'M11 14L15 6L17 8L13 15Z', silk, true)
  ellipse(c, 12.5, 14, 1.4, 1.4, '#ffdc81')
  c.restore()
  paint(c, 'M-13 -48Q-3 -46 7 -50L5 -36Q-5 -33 -16 -37Z', silk, true)
  paint(c, 'M-14 -39L-5 -37L5 -39L5 -37L-5 -35L-15 -37Z', '#fff7de')
  paint(c, 'M-13 -50Q-3 -47 7 -52L9 -48Q0 -43 -13 -47Z', '#402539', true)
  c.font = 'bold 9px sans-serif'
  c.textAlign = 'center'
  c.strokeText(String(id + 1), -5, -38)
  c.fillStyle = 'white'
  c.fillText(String(id + 1), -5, -38)
  c.restore()
}
