import { multiplayer } from './game.config.js'
export const onlineModeIds = ['marbles', 'horses', 'arena', 'evolution']
export const modeIds = [...onlineModeIds, 'raid']
export function isOnline(profile) {
  if (profile === 'online') return true
  if (profile === 'offline') return false
  return multiplayer === true
}
