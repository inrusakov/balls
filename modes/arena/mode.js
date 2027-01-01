import { advance, create, hue, step, weapons } from './combat.js'
import { createView } from './scene.js'
let draw
const $ = (id) => document.getElementById(id)
export const arena = {
  id: 'arena',
  startLabel: 'Начать бой',
  stopLabel: 'Завершить бой',
  againLabel: 'Ещё бой',
  resultLabel: 'Итоги боя',
  create,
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
      : (r.time < 5.3 ? 'Копья' : r.time < 46 ? 'Ближний бой' : 'Ярость') + ' · ' + r.alive + ' в бою',
  standings: (r) =>
    r.finish.length === r.balls.length
      ? r.finish
      : [...r.balls.filter((b) => !b.dead).sort((a, b) => b.hp - a.hp), ...r.finish],
  status: (r, b) =>
    r.finish.length === r.balls.length
      ? (b.winner ? 'Победа · ' : '') + '☠ ' + b.kills
      : b.dead
        ? 'Выбыл'
        : Math.ceil(b.hp) + ' HP',
  avatar(id) {
    const badge = document.createElement('i')
    badge.className = 'helm'
    badge.style.setProperty('--dye', 'hsl(' + hue(id) + ' 90% 60%)')
    badge.title = weapons[id % weapons.length].name
    return badge
  },
  detail: (id) => weapons[id % weapons.length].name,
}
