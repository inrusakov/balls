import {attach} from './multiplayer.js'
import { create, advance, step } from './engine.js'
import { meadow, avatar, region } from './meadow.js'

const canvas = document.getElementById('meadow')
export const horses = {
  attach,
  id: 'horses',
  startLabel: 'Начать скачки',
  step,
  avatar,
  region,
  create,
  advance,
  render: (race) => meadow(canvas, race),
  status: (race, b) => (race.time < b.boostUntil ? '×2' : (b.effect?.name ?? '')),
  prepare() {
    canvas.hidden = false
  },
  stop() {
    canvas.hidden = true
  },
}
