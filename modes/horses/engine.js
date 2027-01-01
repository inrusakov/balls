import { runGallop, step } from './gallop.js'
export { createGallop as create, step } from './gallop.js'
export const advance = (race, dt = step) => runGallop(race, dt)
