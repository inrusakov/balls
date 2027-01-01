import { create, advance, step, color, wall, keep, order } from './engine.js'
import { render } from './scene.js'
const $ = (id) => document.getElementById(id)
export const raid = {
  id: 'raid',
  create,
  advance,
  step,
  startLabel: 'Начать набег',
  stopLabel: 'Завершить набег',
  againLabel: 'Новый набег',
  resultLabel: 'Итоги осады',
  avatar(id) {
    const banner = document.createElement('i')
    banner.className = 'pennant'
    banner.style.background = color(id)
    return banner
  },
  prepare() {
    $('siege').hidden = false
  },
  stop() {
    $('siege').hidden = true
  },
  region: (r) => 'Штурм ' + Math.min(r.turn + 1, r.balls.length) + ' из ' + r.balls.length,
  standings: (r) => [...r.balls].sort(order),
  status: (r, b) => (b.taken ? b.elapsed.toFixed(2) + ' с' : !b.started ? 'Ждёт' : b.damage + ' урона'),
  render(r) {
    const { b, units, t, boost, breach } = r.wave
    render($('field'), r)
    const set = (id, value) => {
      const el = $(id)
      if (el.textContent !== value) el.textContent = value
    }
    set('general', b.name)
    $('general').style.color = color(b.id)
    set('company', units.filter((u) => u.hp).length + ' / ' + units.length)
    set('objective', breach == null ? 'Стена' : 'Цитадель')
    const hp = breach == null ? wall - b.damage : wall + keep - b.damage
    set('integrity', String(hp))
    $('fortHealth').value = hp / (breach == null ? wall : keep)
    set('raidClock', (b.elapsed ?? t).toFixed(2) + ' с')
    const notice = b.taken
      ? 'Замок разрушен!'
      : t - r.wave.reinforced < 1.4
        ? 'Подкрепление!'
        : t < 1.6
          ? 'В атаку!'
          : breach != null && t - breach < 1.5
            ? 'Стена пробита!'
            : boost
              ? 'Боевой клич!'
              : ''
    set('signal', notice)
  },
}
