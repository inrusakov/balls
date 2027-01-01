import './style.css'
import markup from './lobby.html?raw'
import { lobby } from './client.js'

// Connect once, after the common game shell has mounted.
export function connect(modes, app, config) {
  if (config?.multiplayer !== true) return
  const main = document.querySelector('main')
  const template = document.createElement('template')
  template.innerHTML = markup
  const elements = template.content
  main.prepend(elements.querySelector('#bar'))
  const add = document.getElementById('add')
  add.hidden = true
  document.getElementById('entries').hidden = true
  for (const id of ['members', 'bot', 'waiting']) add.before(elements.querySelector('#' + id))
  document.body.append(elements)
  lobby(modes, app, config)
}
