import assert from 'node:assert/strict'
import { step } from './gallop.js'
import { createGallop, runGallop, distance, spells, cooldown, weight } from './gallop.js'
for (const gap of [0, 5, 20, 40, 90]) {
  assert(cooldown(gap + 1) < cooldown(gap))
  assert(weight(gap + 1, 0) / weight(gap + 1, 25) > weight(gap, 0) / weight(gap, 25))
}
let seed = 123
const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
for (const n of [2, 4, 10, 30, 60]) {
  const times = []
  const seen = new Set()
  for (let k = 0; k < 5; k++) {
    const r = createGallop(
      Array.from({ length: n }, (_, i) => 'Horse ' + i),
      random,
    )
    let lastCast = -Infinity
    assert.equal(r.carrots.length, 0)
    while (r.finish.length < n && r.time < 90) {
      runGallop(r, step)
      assert.equal(r.carrots.length, Math.floor((r.time + 1e-9) / 16))
      for (const shot of r.shots) {
        if (shot.start !== lastCast) {
          assert(shot.start - lastCast >= 0.75)
          lastCast = shot.start
        }
        assert.equal(r.shots.length, 1)
        assert.notEqual(shot.target, shot.caster)
        seen.add(shot.spell)
      }
    }
    assert.equal(new Set(r.finish).size, n)
    assert(r.hits >= n)
    assert(r.carrots.every((item) => item.eaten))
    assert(r.finish.every((b, i) => b.s === distance && (!i || b.time >= r.finish[i - 1].time)))
    times.push(Math.round(r.time))
  }
  assert.equal(seen.size, spells.length)
  assert(Math.abs(times.reduce((a, b) => a + b) / times.length - 72) < 4)
  console.log('Скачки', n, times)
}

const snack = createGallop(['A', 'B'], () => 0.1)
snack.time = 16 - step
snack.nextCast = 30
runGallop(snack, step)
assert.equal(snack.carrots.length, 1)
const [lucky, other] = snack.balls
lucky.s = other.s = snack.carrots[0].s
runGallop(snack, step)
assert(lucky.boostUntil > snack.time && other.boostUntil === 0)
for (let i = 0; i < 120; i++) {
  other.s = lucky.s
  runGallop(snack, step)
}
assert(Math.abs(lucky.speed / other.speed - 2) < 0.001)
const end = lucky.boostUntil
while (snack.time < end + 0.1) runGallop(snack, step)
assert.equal(lucky.boostUntil, end)

// Equal slices of the random range for every active lane, regardless of place.
const counts = [0, 0, 0, 0]
for (let i = 0; i < 300; i++) {
  const lanes = createGallop(['A', 'B', 'C', 'D'], () => (i + 0.5) / 300)
  lanes.balls[1].time = 10
  lanes.balls[2].s = 300
  lanes.time = lanes.nextCarrot - step
  runGallop(lanes, step)
  counts[lanes.carrots.at(-1).id]++
}
assert.deepEqual(counts, [100, 0, 100, 100])
