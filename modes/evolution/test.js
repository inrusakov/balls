import { create, advance, consume } from './life.js'
import assert from 'node:assert/strict'
let state = 341
const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
const duel = create(['а', 'б'], random)
const [a, b] = duel.balls
b.power = 62
b.max = 200
b.hp = 1
a.hp = 50
consume(duel, a, b)
assert.deepEqual([a.hp, a.max, a.power], [250, 300, 74])
for (const n of [2, 3, 4, 6, 10, 20, 40, 60]) {
  const times = []
  for (let i = 0; i < 12; i++) {
    const r = create(
      Array.from({ length: n }, (_, i) => 'Игрок ' + i),
      random,
      [0.52, 1, 1.8][i % 3],
    )
    while (r.finish.length < n && r.time < 110) advance(r)
    assert.equal(new Set(r.finish).size, n)
    assert(r.finish[0].winner)
    const eaten = r.balls.reduce((sum, b) => sum + b.food, 0)
    assert.equal(r.finish[0].power, n * 12 + eaten)
    assert.equal(r.finish[0].max, 100 * n + 2 * eaten)
    assert.equal(
      r.balls.reduce((sum, b) => sum + b.kills, 0),
      n - 1,
    )
    assert(r.time >= 60 && r.time <= 105)
    times.push(r.time)
  }
  console.log(n, Math.min(...times), Math.max(...times))
}
