import { advance, create, hue, step, weapons } from './combat.js'
import { createView } from './scene.js'
let draw
const $ = (id) => document.getElementById(id)
export const arena = {
  id: 'arena',
  startLabel: 'Начать бой',
  stopLabel: 'Завершить бой',
  againLabel: 'Ещё бой',
  resultLabel: 'Время в бою',
  create(names) {
    const pit = $('pit')
    return create(names, Math.random, pit.clientWidth / Math.max(1, pit.clientHeight))
  },
  advance,
  step,
  prepare() {
    draw ??= createView($('pit'), $('badges'))
    $('colosseum').hidden = false
  },
  render: (r) => draw(r),
  stop() {
    $('colosseum').hidden = true
  },
  region: (r) =>
    r.won
      ? 'Победа'
      : (r.volleys.at(-1)?.done === false
          ? 'Залп через ' + Math.ceil(r.volleys.at(-1).end - r.time) + ' с'
          : r.time < 7
            ? 'Схватка'
            : r.time < 46
              ? 'Ближний бой'
              : 'Ярость') +
        ' · ' +
        r.alive +
        ' в бою',
  standings: (r) =>
    r.finish.length === r.balls.length
      ? r.finish
      : [...r.balls.filter((b) => !b.dead).sort((a, b) => b.hp - a.hp), ...r.finish],
  status: (r, b) =>
    b.winner ? 'Победа' : b.dead ? b.fell.toFixed(2).replace('.', ',') + ' с' : Math.ceil(b.hp) + ' HP',
  avatar(id) {
    const badge = document.createElement('i')
    badge.className = 'helm'
    badge.style.setProperty('--dye', 'hsl(' + hue(id) + ' 90% 60%)')
    badge.title = weapons[id % weapons.length].name
    return badge
  },
  detail: (id) => weapons[id % weapons.length].name,
}
