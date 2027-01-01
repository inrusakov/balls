import assert from 'node:assert/strict'
import { create, advance, step, wall, keep } from './engine.js'
assert.throws(() => create([]))
const events = new Set()
function run(n) {
  let seed = 123
  const game = create(
    Array.from({ length: n }, (_, i) => 'Генерал ' + i),
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  )
  while (game.turn < n) {
    assert(game.time < n * 45)
    const w = game.wave
    assert.equal(w.b.id, game.turn)
    if (!w.t) {
      assert.equal(w.b.damage, 0)
      assert.equal(w.units.length, 16)
      assert(w.units.every((u) => u.hp === u.max))
    }
    if (w.reinforced > 0) events.add('reserve')
    if (w.boost) events.add('rally')
    for (const s of w.shots) events.add(s.arrow ? 'arrow' : 'gun' + s.gun)
    advance(game, step)
  }
  assert.equal(game.finish.length, n)
  for (const [i, b] of game.finish.entries()) {
    assert(b.elapsed > 0 && b.elapsed < 45)
    assert(b.taken && b.damage === wall + keep)
    assert.equal(b.taken, true)
    const prev = game.finish[i - 1]
    if (prev) assert(prev.elapsed <= b.elapsed)
  }
  if (n > 1) assert(game.finish[0].elapsed < game.finish.at(-1).elapsed)
  return game.finish
}
for (const n of [1, 4, 12, 60]) assert.deepEqual(run(n), run(n))
assert.deepEqual(events, new Set(['gun0', 'gun1', 'arrow', 'rally', 'reserve']))
console.log('Raid OK')
