import { createGallop, runGallop, step } from './gallop.js'
import { meadow, avatar, region } from './meadow.js'

const canvas = document.getElementById('meadow')
export const horses = {
  id: 'horses',
  startLabel: 'Начать скачки',
  step,
  avatar,
  region,
  create: createGallop,
  advance: runGallop,
  render: (race) => meadow(canvas, race),
  status: (race, b) => (race.time < b.boostUntil ? '×2' : (b.effect?.name ?? '')),
  prepare() {
    canvas.hidden = false
  },
  stop() {
    canvas.hidden = true
  },
}
