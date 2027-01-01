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
    const foes = r.balls.map(() => new Set())
    while (r.finish.length < n && r.time < 105) {
      advance(r)
      if (n === 4 && r.time > 10 && r.time < 40)
        for (const b of r.balls) if (b.action?.hit) foes[b.id].add(b.action.target.id)
    }
    if (n === 4) assert(foes.every((set) => set.size > 1))
    assert(r.time >= 60 && r.time <= 79)
    for (let i = 2; i < n; i++) assert(r.finish[i - 1].fell >= r.finish[i].fell)
    assert(r.volleys.every((v) => Math.abs(v.end - v.start - 3) < 1e-8))
    assert.equal(r.throws, n * 2)
    assert(r.balls.every((b) => b.spears === 0 && Number.isFinite(b.hp)))
    assert.equal(r.volleys.filter((v) => v.done).length, 2)
    assert.equal(new Set(r.finish).size, n)
    assert(r.finish[0].winner)
    assert.equal(
      r.balls.reduce((sum, b) => sum + b.kills, 0),
      n - 1 - r.arrowKills,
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
import { court } from './tribune.js'
import { arena } from './mode.js'
const cue = court(scene, 7)
const pair = create(['A', 'B'], random)
while (pair.time < 1) advance(pair)
assert(pair.balls.some((b) => b.stride > 0))
assert(pair.balls.some((b) => b.action?.type === 'throw' || b.spears < 2))
const [weak, strong] = pair.balls
Object.assign(weak, { hp: 42, x: 0, z: 0 })
Object.assign(strong, { hp: 90, x: 1.3, z: 0 })
pair.shots = []
pair.time = 25
pair.random = () => 0
for (const b of pair.balls) Object.assign(b, { next: 35, action: null, spears: 0, vx: 0, vz: 0 })
advance(pair)
assert(weak.evading && !strong.evading)
assert(cue(pair))
assert(arena.region(pair).includes('Залп через 3 с'))
while (pair.time < 28.1) {
  advance(pair)
  cue(pair)
  scene.updateMatrixWorld()
  scene.traverse((m) => assert(m.matrixWorld.elements.every(Number.isFinite)))
}
assert(!pair.volleys[0].hits.includes(weak.id))
assert.equal(weak.hp, 42)
assert.equal(arena.status(pair, { dead: true, fell: 41.123, kills: 4 }), '41,12 с')
assert.equal(arena.status(pair, { winner: true }), 'Победа')
