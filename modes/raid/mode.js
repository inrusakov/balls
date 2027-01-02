import { create, advance, step, color } from './engine.js'
import { render } from './scene.js'
const $ = (id) => document.getElementById(id)
const bark = new Audio(new URL('./bark.wav', import.meta.url).href)
bark.volume = 0.45
let barkAt, nextBark
export const raid = {
  id: 'raid',
  create,
  advance,
  step,
  startLabel: 'Начать набег',
  stopLabel: 'Завершить набег',
  againLabel: 'Новый набег',
  resultLabel: 'Суммарный урон',
  avatar(id) {
    const banner = document.createElement('i')
    banner.className = 'pennant'
    banner.style.background = color(id)
    return banner
  },
  prepare() {
    barkAt = -10
    nextBark = 3
    $('siege').hidden = false
  },
  stop() {
    bark.pause()
    $('siege').hidden = true
  },
  region: () => 'Суммарный урон',
  standings: (r) => r.ranking,
  status: (r, b) =>
    (r.wave.elapsed == null && r.time - b.changed < 1.6 ? (b.change > 0 ? '▲ ' : '▼ ') : '') + b.damage,
  render(r) {
    const w = r.wave
    const audible = $('sound').getAttribute('aria-pressed') === 'true'
    if (!audible && !bark.paused) bark.pause()
    if (w.elapsed == null && w.t >= nextBark) {
      barkAt = w.t
      nextBark = w.t + 5 + Math.random() * 5
      if (audible) {
        bark.currentTime = 0
        bark.play().catch(() => {})
      }
    }
    render($('field'), r, w.t - barkAt)
    $('fortHealth').value = (w.total - w.damage) / w.total
  },
}
