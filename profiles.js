import { multiplayer } from './game.config.js'
export const modeIds = ['marbles', 'horses', 'arena', 'evolution']
export function isOnline(profile) {
  if (profile === 'online') return true
  if (profile === 'offline') return false
  return multiplayer === true
}
