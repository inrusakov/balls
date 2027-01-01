// Paint the distant sky once per resize, independently of the moving track.
export function sky(canvas, w, h) {
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const glow = (a, b, size, colors) => {
    const g = ctx.createRadialGradient(a, b, 0, a, b, size)
    colors.forEach(([at, c]) => g.addColorStop(at, c))
    ctx.fillStyle = g
    ctx.fillRect(a - size, b - size, size * 2, size * 2)
  }
  // Combine several scales of star dust. Generate once on resize, then drift the layers in CSS.
  ctx.fillStyle = '#030416'
  ctx.fillRect(0, 0, w, h)
  glow(w * 0.53, h * 0.24, w * 0.62, [
    [0, '#7425b9'],
    [0.46, '#2d1261'],
    [1, '#06021c00'],
  ])
  glow(w * 0.93, h * 0.72, w * 0.4, [
    [0, '#1465ad'],
    [0.5, '#132f79aa'],
    [1, '#05051b00'],
  ])
  ctx.globalCompositeOperation = 'screen'
  for (let i = 0; i < 3200; i++) {
    const x = Math.random()
    const y = 0.66 - 0.56 * x + Math.sin(10 * x) * 0.09
    const noise = (Math.random() + Math.random() - 1) * 0.32
    const size = (0.005 + 0.13 * Math.random() ** 3) * h
    glow(x * w, (y + noise) * h, size, [
      [0, i % 4 ? '#b24bff0b' : '#5288ff18'],
      [1, '#54008800'],
    ])
  }
  for (let i = 0; i < (w * h) / 240; i++) {
    const a = Math.random() * w,
      b = Math.random() * h
    const size = 0.35 + Math.random() ** 6 * 1.65
    ctx.fillStyle = 'rgba(233,225,255,' + (0.3 + 0.7 * Math.random()) + ')'
    ctx.fillRect(a, b, size, size)
    if (i % 38 === 0)
      glow(a, b, 6, [
        [0, '#fff'],
        [0.25, '#c781ffaa'],
        [1, '#9577ff00'],
      ])
    if (i % 193 === 0) {
      ctx.fillStyle = '#fef4ff99'
      ctx.fillRect(a - 5, b, 11, 1)
      ctx.fillRect(a, b - 5, 1, 11)
    }
  }
}

const planet = document.querySelector('#planet')
const p = planet.getContext('2d')
p.translate(400, 220)
p.rotate(-0.29)
function rings(front) {
  for (let i = 0; i < 92; i++) {
    if (i > 57 && i < 64) continue
    p.strokeStyle = i % 4 ? '#ad8afb88' : '#a2dcffbb'
    p.lineWidth = 1 + Math.random() * 1.7
    p.beginPath()
    p.ellipse(0, 0, 211 + i * 1.86, 35 + i * 0.33, 0, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI)
    p.stroke()
  }
}
rings(false)
const atmosphere = p.createRadialGradient(-64, 52, 15, 0, 0, 154)
for (const [stop, color] of [
  [0, '#04041a'],
  [0.64, '#141543'],
  [0.91, '#5f51af'],
  [0.98, '#8bdcff'],
  [1, '#fff'],
])
  atmosphere.addColorStop(stop, color)
p.fillStyle = atmosphere
p.shadowBlur = 36
p.shadowColor = '#746aff'
p.beginPath()
p.arc(0, 0, 154, 0, 2 * Math.PI)
p.fill()
p.shadowBlur = 0
rings(true)

const cosmos = document.querySelector('#cosmos')
for (let i = 0; i < 48; i++) {
  const spark = document.createElement('i')
  spark.style.setProperty('--orbit', 52 + Math.random() * 40 + '%')
  spark.style.animationDuration = 5 + Math.random() * 10 + 's'
  spark.style.animationDelay = -Math.random() * 15 + 's'
  cosmos.append(spark)
}
for (let i = 0; i < 5; i++) {
  const comet = document.createElement('div')
  comet.className = 'comet'
  comet.style.top = i * 8 - 7 + 'vh'
  comet.style.animationDelay = -i * 1.6 + 's'
  cosmos.before(comet)
}
