import { mount } from './player.js'
import { marbles } from './modes/marbles/mode.js'
import { horses } from './modes/horses/mode.js'

import { arena } from './modes/arena/mode.js'
import { evolution } from './modes/evolution/mode.js'
import { raid } from './modes/raid/mode.js'
import { modeIcon } from './icons.js'
const configUrl = new URL('game.config.js', document.baseURI)
configUrl.searchParams.set('v', Date.now().toString())
const config = await import(/* @vite-ignore */ configUrl.href).catch(() => ({ multiplayer: false }))
const modes = [marbles, horses, arena, evolution, raid].filter((m) => config.multiplayer !== true || m.attach)
document.getElementById('raid').hidden = config.multiplayer === true
for (const mode of modes) document.querySelector('#' + mode.id + ' strong').prepend(modeIcon(mode.id))
const app = mount(modes)
if (config.multiplayer === true) {
  document.querySelector('main').hidden = true
  const { connect } = await import('./online/index.js')
  connect(modes, app, config)
}
