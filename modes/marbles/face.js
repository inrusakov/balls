// Eyelid boundaries and iris centres in source pixels, including the sprite sheet offsets.
const eyes = [
  [
    [372, 614, 30, 18, 'M286 618 C298 545 400 544 432 619 Q434 631 416 633 C362 640 298 646 286 618Z'],
    [691, 614, 30, 18, 'M625 621 C644 555 753 534 772 616 Q774 639 740 638 Q633 639 625 621Z'],
  ],
  [
    [175, 504, 18, 8, 'M125 498 Q156 493 211 528 Q136 537 125 498Z'],
    [355, 504, 18, 8, 'M318 528 Q366 492 405 496 Q408 530 318 528Z'],
  ],
  [[871, 511, 17, 7, 'M819 509 Q863 476 918 506 Q870 524 819 509Z']],
  [
    [1187, 486, 11, 15, 'M1131 484 C1132 426 1214 423 1223 490 Q1225 506 1190 511 Q1134 521 1131 484Z'],
    [1358, 486, 11, 15, 'M1323 492 C1326 429 1411 416 1415 484 Q1415 522 1367 513 Q1322 508 1323 492Z'],
  ],
  [
    [421, 624, 30, 10, 'M271 650 Q325 614 399 611 Q440 606 455 649 Q446 660 410 664 Q285 705 271 650Z'],
    [656, 641, 30, 10, 'M624 665 Q626 624 657 631 Q710 636 797 665 Q790 706 690 682 Q632 675 624 665Z'],
  ],
].map((pair) => pair.map(([x, y, r, travel, path]) => ({ x, y, r, travel, mask: new Path2D(path) })))
const portrait = document.querySelector('#head img')
const head = document.querySelector('#head')
const mouth = document.querySelector('#mouth')
const ctx = document.querySelector('#features').getContext('2d')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const pulse = (t, center, width) => Math.max(0, 1 - Math.abs(t - center) / width)
function oval(x, y, w, h, fill) {
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
}
function eye({ x, y, r, travel, mask }, side, close, gaze, phase) {
  if (!portrait.naturalWidth) return
  ctx.save()
  ctx.clip(mask)
  // Keep the original hatching and highlights by using the portrait's own irises.
  const dx = gaze * travel
  const shade = ctx.createRadialGradient(x, y, 0, x, y, 4.2 * r)
  shade.addColorStop(0, side ? '#f1e4ff' : '#fffaf3')
  shade.addColorStop(1, side ? '#9053ad' : '#d7b6c1')
  oval(x, y, r + 2, r + 2, shade)
  ctx.save()
  ctx.beginPath()
  ctx.arc(x + dx, y, r, 0, Math.PI * 2)
  ctx.clip()
  ctx.drawImage(portrait, (side ? 691 : 372) - 30, 584, 60, 60, x + dx - r, y - r, 2 * r, 2 * r)
  ctx.restore()
  if (close > 0) {
    const h = phase === 2 ? 54 : phase === 0 ? 21 : 48
    const edge = y - h * 1.25 + close * h * 1.95
    const skin = ctx.createLinearGradient(x, y - h, x, y + h)
    skin.addColorStop(0, side ? '#34133d' : '#933c32')
    skin.addColorStop(0.8, side ? '#a44791' : '#ffb273')
    skin.addColorStop(1, side ? '#491644' : '#be5141')
    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.moveTo(x - 110, y - 90)
    ctx.lineTo(x - 110, edge + 8)
    ctx.quadraticCurveTo(x, edge - 12, x + 110, edge + 8)
    ctx.lineTo(x + 110, y - 90)
    ctx.fill()
    ctx.lineWidth = h * 0.18
    ctx.strokeStyle = '#17091c'
    ctx.stroke()
    ctx.clip()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = '#34102699'
    for (let j = -90; j < 90; j += 6) {
      ctx.beginPath()
      ctx.moveTo(x + j, y - h)
      ctx.lineTo(x + j + 10, y - h * 0.35)
      ctx.stroke()
    }
  }
  ctx.restore()
}
// Use the open-mouth cel from the same sheet so the shading matches the eyes.
const sheet = new Image()
sheet.src = new URL('./emotions.png', import.meta.url).href
const lips = document.createElement('canvas')
lips.width = 300
lips.height = 214
sheet.onload = () => {
  const paint = lips.getContext('2d')
  paint.drawImage(sheet, 1122, 627, 300, 214, 0, 0, 300, 214)
  paint.globalCompositeOperation = 'destination-in'
  paint.translate(150, 107)
  paint.scale(1, 0.71)
  const mask = paint.createRadialGradient(0, 0, 99, 0, 0, 151)
  mask.addColorStop(0, 'black')
  mask.addColorStop(1, 'transparent')
  paint.fillStyle = mask
  paint.fillRect(-151, -151, 302, 302)
}
function spit(y, amount) {
  const h = 93 + amount * 76
  ctx.globalAlpha = Math.min(1, amount * 4)
  ctx.drawImage(lips, 110, y - h / 2, 300, h)
  ctx.globalAlpha = 1
}
export const release = 0.32
export function animateFace(phase, time, age, aim = 0) {
  const mouthY = phase === 3 ? 585 : phase === 0 ? 610 : 598
  ctx.resetTransform()
  ctx.clearRect(0, 0, 512, 820)
  const action = age >= 0 && age < 0.67
  const t = time % 6
  const wink = pulse(t, 1.7, 0.26)
  const blink = pulse(t, 4.4, 0.15)
  const gaze = action ? aim : Math.tanh(3 * Math.sin(time * 1.65)) * 0.85
  const windup = pulse(age, 0.21, 0.21),
    launch = pulse(age, release + 0.07, 0.22)
  if (!reduced.matches) {
    ctx.save()
    if (phase === -1 || phase === 3) {
      // The menu image is contained at 3:4. Other faces fill a cropped sprite cell.
      const scale = 512 / (0.77 * 1448)
      ctx.setTransform(scale, 0, 0, 820 / 1448, 256 - 543 * scale, 0)
    } else ctx.translate(-phase * 512, -102.4)
    eyes[phase + 1].forEach((spec, i) => {
      const close = Math.min(1, 1.35 * Math.max(blink, i === 0 ? wink : 0, windup * 0.6))
      if (phase === 1) {
        const open = Math.min(1, 1.8 * pulse(age, 0.3, 0.3))
        if (!open) return
        ctx.save()
        ctx.globalAlpha = open
        ctx.fillStyle = '#e6c6ef'
        ctx.fill(spec.mask)
        eye(spec, 1, 0, gaze, phase)
        ctx.restore()
      } else eye(spec, i, close, gaze, phase)
    })
    ctx.restore()
    head.style.transform = `translate(${aim * launch * 14}%,${launch * 7 - windup * 5}%) rotate(${aim * (launch * 10 - windup * 9)}deg) scale(${1 + launch * 0.14 - windup * 0.08})`
  }
  if (action && phase !== 3) spit(mouthY, pulse(age, release, 0.3))
  mouth.style.top = mouthY / 8.2 + '%'
  return mouth.getBoundingClientRect()
}

// The menu has no running simulation clock.
function idle(now) {
  if (!document.body.classList.contains('running')) animateFace(-1, now / 1000, -1)
  requestAnimationFrame(idle)
}
requestAnimationFrame(idle)
