import {attach} from './multiplayer.js'
import { create, advance, step } from './engine.js'
import { maps } from './maps.js'
import { colorFor } from './race.js'
import { sky } from './sky.js'
import { view } from './view.js'

const map = maps[0]
let draw
export const marbles = {
  attach,
  id: 'marbles',
  startLabel: 'Начать заезд',
  step,
  advance,
  create,
  avatar(id) {
    const dot = document.createElement('div')
    dot.className = 'ball'
    dot.style.setProperty('--c', colorFor(id))
    return dot
  },
  background() {
    sky(document.getElementById('sky'), innerWidth, innerHeight)
  },
  prepare() {
    draw ??= view(document.getElementById('world'), map)
    draw.resize()
    document.getElementById('mood').hidden = true
  },
  resize: () => draw.resize(),
  render: (race) => draw(race, true),
  stop() {
    document.body.classList.remove('has-mood', 'drunk')
    document.getElementById('mood').hidden = true
  },
}
