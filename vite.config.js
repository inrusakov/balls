import { isOnline } from './profiles.js'
import { resolve } from 'node:path'
export default async ({ mode, command }) => {
  const enabled = isOnline(mode)
  return {
    plugins: [
      {
        name: 'runtime-game-config',
        apply: 'serve',
        transform(_, id) {
          if (id.split('?')[0] === resolve('game.config.js')) return 'export const multiplayer = ' + enabled
        },
      },
      ...(command === 'serve' && enabled ? [(await import('./online/dev.js')).default] : []),
    ],
  }
}
