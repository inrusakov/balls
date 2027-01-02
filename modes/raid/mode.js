import { create, advance, step, color } from './engine.js'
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
  resultLabel: 'Урон по замку',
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
  region: () => 'Урон по замку',
  standings: (r) => r.ranking,
  status: (r, b) =>
    (r.wave.elapsed == null && r.time - b.changed < 1.6 ? (b.change > 0 ? '▲ ' : '▼ ') : '') + b.damage,
  render(r) {
    const w = r.wave,
      leader = r.ranking[0]
    render($('field'), r)
    const set = (id, value) => {
      const el = $(id)
      if (el.textContent !== value) el.textContent = value
    }
    set('general', w.damage ? leader.name : 'Все в сборе')
    $('general').style.color = w.damage ? color(leader.id) : '#fff'
    set('company', String(leader.damage))
    const breached = w.breach != null
    set('objective', breached ? 'Цитадель' : 'Стена')
    const hp = (breached ? w.total : w.wall) - w.damage
    set('integrity', String(hp))
    $('fortHealth').value = hp / (breached ? w.total - w.wall : w.wall)
    const margin = leader.damage - (r.ranking[1]?.damage ?? leader.damage)
    set('raidClock', r.balls.length === 1 ? '' : margin ? '+' + margin : w.damage ? '=' : 'Старт')
    set(
      'signal',
      w.elapsed != null
        ? 'Замок разрушен!'
        : w.t < 2.8
          ? 'Все в атаку!'
          : breached && w.t - w.breach < 1.6
            ? 'Стена пробита!'
            : w.t - w.pass < 1
              ? 'Смена лидера!'
              : '',
    )
  },
}
