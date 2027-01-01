import { create, advance } from './combat.js'
import assert from 'node:assert/strict'
let seed = 100
const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
for (const n of [2, 3, 4, 6, 12, 24, 40]) {
  const times = []
  for (let k = 0; k < 8; k++) {
    const r = create(
      Array.from({ length: n }, (_, i) => 'Игрок ' + i),
      random,
    )
    while (r.finish.length < n && r.time < 105) advance(r)
    assert.equal(r.throws, n * 2)
    assert(r.balls.every((b) => b.spears === 0 && Number.isFinite(b.hp)))
    assert(r.time >= 60 && r.time <= 79)
    assert.equal(new Set(r.finish).size, n)
    assert(r.finish[0].winner)
    assert.equal(
      r.balls.reduce((sum, b) => sum + b.kills, 0),
      n - 1,
    )
    times.push(Math.round(r.time))
  }
  console.log(n, times.join(' '))
}
import { Scene } from 'three'
import { fighter } from './models.js'
const scene = new Scene()
const fight = create(['A', 'B', 'C', 'D', 'E', 'F'], random)
const models = fight.balls.map((b) => fighter(scene, b))
const attacks = new Set()
while (fight.time < 20) {
  advance(fight)
  for (const b of fight.balls) {
    if (b.action?.hit) attacks.add(b.action.type)
    models[b.id].pose(fight.time, false)
  }
  scene.updateMatrixWorld()
  scene.traverse((m) => assert(m.matrixWorld.elements.every(Number.isFinite)))
}
assert.equal(attacks.size, 7)
