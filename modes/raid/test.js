import assert from 'node:assert/strict'
import { create, advance, step, wall, keep } from './engine.js'
assert.throws(() => create([]))
function run(n, seed = 123) {
  const r = create(
    Array.from({ length: n }, (_, i) => 'Отряд ' + i),
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  )
  const w = r.wave
  assert.equal(w.units.length, n * 6)
  assert.equal(w.total, n * (wall + keep))
  let passes = 0,
    leader,
    events = new Set()
  for (let tick = 0; !r.finish.length; tick++) {
    assert(tick < 100 / step)
    advance(r)
    if (!tick) assert(w.units.every((u) => u.moving))
    if (tick === 600) assert(r.balls.every((b) => b.damage > 0))
    if (w.t > 10 && leader !== r.ranking[0]) {
      if (leader) passes++
      leader = r.ranking[0]
    }
    if (tick % 30 === 0) {
      if (r.balls.some((b) => b.boost)) events.add('rally')
      for (const s of w.shots) events.add(s.arrow ? 'arrow' : 'gun' + s.gun)
      assert.equal(
        r.balls.reduce((sum, b) => sum + b.damage, 0),
        w.damage,
      )
      r.ranking.forEach((b, i) => {
        assert.equal(b.rank, i + 1)
        if (i) assert(r.ranking[i - 1].damage >= b.damage)
      })
    }
  }
  assert.equal(r.finish.length, n)
  assert.equal(w.damage, w.total)
  assert(w.breach > 0 && w.breach < w.elapsed)
  assert.equal(w.elapsed, r.time)
  assert.deepEqual(r.finish, r.ranking)
  assert.equal(
    r.finish.reduce((sum, b) => sum + b.damage, 0),
    w.total,
  )
  if (n === 4) {
    assert(passes > 0)
    assert.deepEqual(events, new Set(['gun0', 'gun1', 'arrow', 'rally']))
  }
  return r.finish.map((b) => [b.id, b.damage])
}
for (const n of [1, 2, 4, 12, 60]) run(n)
assert.deepEqual(run(4), run(4))
assert.notDeepEqual(run(4), run(4, 456))
const tie = create(['А', 'Б'], () => 0.5)
while (!tie.finish.length && tie.wave.t < 110) advance(tie)
assert.deepEqual(
  tie.finish.map((b) => b.damage),
  [wall + keep, wall + keep],
)
console.log('Concurrent siege OK')
