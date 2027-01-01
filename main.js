import { mount } from './player.js'
import { marbles } from './modes/marbles/mode.js'
import { horses } from './modes/horses/mode.js'

import { arena } from './modes/arena/mode.js'
import { evolution } from './modes/evolution/mode.js'
import { modeIcon } from './icons.js'
const modes = [marbles, horses, arena, evolution]
for (const mode of modes) document.querySelector('#' + mode.id + ' strong').prepend(modeIcon(mode.id))
const app = mount(modes)
const configUrl = new URL('game.config.js', document.baseURI)
configUrl.searchParams.set('v', Date.now().toString())
const config = await import(/* @vite-ignore */ configUrl.href)
if (config.multiplayer === true) {
  document.querySelector('main').hidden = true
  const { connect } = await import('./online/index.js')
  connect(modes, app, config)
}
