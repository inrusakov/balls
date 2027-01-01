import { maps } from './maps.js'
import { createRace } from './race.js'
export { advance, step } from './race.js'
export const create = (names, random) => createRace(names, maps[0], true, random)
