import {attach} from './multiplayer.js'
import { create, advance, step } from './engine.js'
import { level } from './life.js'
import { draw, avatar } from './cells.js'
const pond = () => document.getElementById('pond')
export const evolution = {
  attach,
  id: 'evolution',
  startLabel: 'Начать эволюцию',
  stopLabel: 'Завершить игру',
  againLabel: 'Сыграть ещё',
  resultLabel: 'Итоги эволюции',
  avatar,
  advance,
  step,
  prepare() {
    pond().hidden = false
  },
  stop() {
    pond().hidden = true
  },
  create(names, random = Math.random, aspect) {
    return create(names, random, aspect ?? pond().clientWidth / pond().clientHeight)
  },
  render: (r) => draw(pond(), r),
  region: (r) =>
    r.won ? 'Победа' : (r.time < 12 ? 'Рост' : r.time < 55 ? 'Охота' : 'Финал') + ' · Осталось ' + r.alive,
  standings: (r) =>
    r.finish.length === r.balls.length
      ? r.finish
      : [...r.balls.filter((b) => !b.dead).sort((a, b) => b.power - a.power), ...r.finish],
  status: (r, b) =>
    b.winner
      ? 'Победа · ⚡' + b.power
      : b.dead
        ? b.fell.toFixed(1) + ' с'
        : level(b.power) + ' ур. · ⚡' + b.power,
}
