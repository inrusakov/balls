import assert from 'node:assert/strict'
import { modeIds, onlineModeIds } from './profiles.js'
import { pathToFileURL } from 'node:url'

for (const id of modeIds) {
  const path = process.argv[2]
    ? process.argv[2] + '/' + id + '/engine/index.mjs'
    : 'modes/' + id + '/engine.js'
  const { create, advance, step } = await import(pathToFileURL(path))
  let seed = 5
  const names = ['Катя', 'Аня', 'Петя', 'Рома']
  const game = create([...names], () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  if (onlineModeIds.includes(id)) {
    const adapter = process.argv[2]
      ? process.argv[2] + '/' + id + '/engine/multiplayer.mjs'
      : 'modes/' + id + '/multiplayer.js'
    const { attach } = await import(pathToFileURL(adapter))
    const manual = [true, true, false, false]
    assert.equal(attach(game, { multiplayer: false, manual }), null)
    assert.equal(attach(game, { multiplayer: true, manual: [true, false, false, false] }), null)
    assert(!game.decide && !game.castTurn && game.balls.every((b) => !b.stock))
    const active = create([...names])
    const controls = attach(active, { multiplayer: true, manual })
    assert(controls.panel(0).choices.length >= 2)
    if (id === 'horses') {
      for (let i = 0; i < 12 / step; i++) advance(active, step)
      const item = active.balls[0].stock[0]
      controls.act({ player: 0, serial: item.serial })
      assert(item.used)
    } else {
      controls.act({ player: 0, serial: 0, choice: 1 })
      assert(controls.panel(0).choices[1].label.endsWith('· 1'))
    }
    controls.bot(1)
    assert.equal(controls.panel(0), null)
  }
  assert(step > 0 && Number.isFinite(step))
  advance(game)
  assert.equal(game.time, step)
  for (let i = 0; i < 180 / step && game.finish.length < names.length; i++) advance(game, step)
  assert.deepEqual(game.finish.map((p) => p.name).sort(), names.sort())
  console.log(id, game.time.toFixed(2), 's')
}
