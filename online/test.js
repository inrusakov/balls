import { attach as horseControls } from '../modes/horses/multiplayer.js'
import { attach as marbleControls } from '../modes/marbles/multiplayer.js'
import { maps } from '../modes/marbles/maps.js'
import { DB } from './local.js'
import assert from 'node:assert/strict'
import worker from './server.js'
import { session } from './play.js'
import { arena } from '../modes/arena/mode.js'
import { evolution } from '../modes/evolution/mode.js'
import { createGallop, runGallop, step } from '../modes/horses/gallop.js'
import { createRace, advance, step as ballStep } from '../modes/marbles/race.js'
async function call(op, player = {}, args = {}, status = 200) {
  const req = new Request('https://test/api/room', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op, id: player.id, key: player.key, ...args }),
  })
  const res = await worker.fetch(req, { DB, localOnline: true })
  const data = await res.json()
  assert.equal(res.status, status, JSON.stringify(data))
  return data
}
const host = await call('create', {}, { name: 'А' })
await call('mode', host, { mode: 'raid' }, 400)
await call('lock', host, { pin: '0012' })
assert.equal((await call('list')).rooms[0].locked, true)
await call('join', { id: host.id }, { name: 'Б', pin: '1234' }, 403)
const [guest] = await Promise.all([
  call('join', { id: host.id }, { name: 'Б', pin: '0012' }),
  call('add', host, { name: 'В' }),
])
await call('start', guest, {}, 403)
const data = await call('start', host)
assert.equal(data.players.length, 3)
const heartbeat = await call('poll', host, { rev: data.rev })
assert(heartbeat.unchanged && !heartbeat.game)
assert.equal(session(data, null, { multiplayer: false }), null)
const clock = session(data, null, { multiplayer: true })
clock.update(data)
const now = performance.now()
const initial = clock.time(now)
assert(Math.abs(clock.time(now + 3700) - initial - 3.7) < 0.001)
assert.equal((await call('list')).rooms.length, 0)
const real = Date.now
Date.now = () => data.game.start + 10
const action = { round: data.game.round, choice: 1 }
await call('act', guest, action)
await call('act', guest, action, 429)
assert.equal((await call('poll', host)).game.events.length, 1)
await call('leave', guest)
assert.equal((await call('poll', host)).game.events.at(-1).type, 'bot')
await call('back', host)
await call('leave', host)
Date.now = real
for (const mode of [
  arena,
  evolution,
  { id: 'horses', attach: horseControls, create: createGallop, advance: runGallop, step },
  {
    id: 'marbles',
    attach: marbleControls,
    create: (n, r) => createRace(n, maps[0], true, r),
    step: ballStep,
    advance,
  },
]) {
  const room = {
    ...data,
    mode: mode.id,
    game: {
      ...data.game,
      manual: [true, true, false],
      events: [0, 1].map((player) => ({
        type: 'act',
        player,
        serial: mode.id === 'horses' ? 1 : 0,
        choice: 1,
        at: mode.id === 'horses' ? 24000 : 1200,
      })),
    },
  }
  function play(delayed) {
    const log = room.game.events
    const net = session({ ...room, game: { ...room.game, events: delayed ? [] : log } }, null, {
      multiplayer: true,
    })
    let r = net.create(mode, ['А', 'Б', 'В'])
    let arrived = false
    if (mode.id === 'evolution') assert.equal(r.food.length, 0)
    let checked = false
    while (r.finish.length < 3 && r.time < 150) {
      if (delayed && !arrived && r.time > 27) {
        arrived = true
        net.update(room)
        r = net.repair(mode, r)
      }
      net.before(r)
      mode.advance(r, mode.step)
      if (mode.id === 'horses' && r.time >= 23 && r.time < 23.1) assert.equal(r.balls[0].stock.length, 2)
      if ((!delayed || arrived) && mode.id === 'marbles' && r.time >= 5 && r.time < 6)
        assert.equal(r.phase, 1)
      if ((!delayed || arrived) && mode.id === 'evolution' && r.buff && !checked) {
        assert.equal(r.buff.kind, 1)
        checked = true
      }
    }
    if (mode.id === 'arena') assert.equal(r.volleys[0].kind, 1)
    assert.equal(r.finish.length, 3)
    return r.finish.map((b) => [b.name, b.time ?? b.fell])
  }
  assert.deepEqual(play(true), play(false))
  console.log(mode.id, 'replay OK')
}
