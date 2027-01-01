import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { modeIds, onlineModeIds } from './profiles.js'
import { multiplayer } from './dist/client/game.config.js'
import worker from './dist/server/index.js'

const get = (path) => worker.fetch(new Request('https://game.test/' + path), {})
const config = await get('game.config.js')
assert.equal(await config.text(), readFileSync('dist/client/game.config.js', 'utf8'))
const html = await (await get('')).text()
assert.match(html, /<div id="entries">/)
assert(!html.includes('id="gate"'))
for (const id of modeIds) {
  assert(html.includes('id="' + id + '"'))
  assert.equal((await get(id + '/')).status, 200)
  const folder = 'dist/client/' + id + '/assets/'
  const code = readdirSync(folder)
    .filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(folder + f, 'utf8'))
    .join('')
  assert.equal(code.includes('multiplayer'), onlineModeIds.includes(id), id + ' wrong network profile')
}
assert(readdirSync('dist/client/assets').some((f) => /^online-.*\.js$/.test(f)))
const req = new Request('https://game.test/api/room', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ op: 'list' }),
})
const response = await worker.fetch(
  req,
  multiplayer
    ? await import('./online/local.js')
    : {
        get DB() {
          throw Error('Offline database read')
        },
      },
)
assert.equal(response.status, multiplayer ? 200 : 404)
console.log('client and worker', multiplayer ? 'online' : 'offline')
