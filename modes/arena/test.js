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
    assert(r.time >= 55 && r.time <= 85)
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
while (pair.time < 1.3) advance(pair)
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
import { fieldFor, clearance, contain, frameFor, depth, follow } from './field.js'
for (const aspect of [0.44, 0.65, 1, 1.4, 1.9, 2.4]) {
  const field = fieldFor(4, aspect)
  const { zoom, centerZ } = frameFor(field, aspect)
  assert(zoom > field.x + 0.55)
  assert(zoom / aspect > (field.z - centerZ) * depth + 0.55)
  assert(zoom / aspect > (field.z + centerZ) * depth + 5.25)
  for (let i = 0; i < 100; i++) {
    const b = { x: random() * 40 - 20, z: random() * 40 - 20 }
    contain(field, b)
    assert(clearance(field, b.x, b.z) >= 0.54999)
  }
  const duel = [
    { x: -0.8, z: 0 },
    { x: 0.8, z: 0 },
  ]
  const overview = follow(field, aspect, duel, true, null, 0)
  let view = overview
  for (let i = 0; i < 120; i++) view = follow(field, aspect, duel, false, view, 1 / 60)
  assert(view.zoom < overview.zoom * 0.8)
  for (let i = 0; i < 120; i++) view = follow(field, aspect, duel, true, view, 1 / 60)
  assert(view.zoom > overview.zoom * 0.99)
  const game = create(['A', 'B', 'C', 'D'], random, aspect)
  while (game.finish.length < 4 && game.time < 90) {
    advance(game)
    const living = game.balls.filter((b) => !b.dead)
    view = follow(field, aspect, living, false, view, 1 / 60)
    for (const b of living) {
      assert(clearance(game.field, b.x, b.z) >= 0.5499)
      assert(Math.abs(b.x - view.x) + 1 <= view.zoom)
      assert((view.z - b.z) * depth + 2 <= view.zoom / aspect)
      assert((b.z - view.z) * depth + 0.5 <= view.zoom / aspect)
    }
  }
  assert.equal(game.finish.length, 4)
}
// A wounded fighter can land a melee hit before the arrows arrive.
const chase = create(['A', 'B'], () => 0)
chase.time = 25
const [runner, rival] = chase.balls
Object.assign(runner, { x: 2.5, z: 0, hp: 32, spears: 0, next: 0 })
Object.assign(rival, { x: 4.1, z: 0, hp: 100, spears: 0, next: 40 })
chase.volleys.push({ x: 0, z: 0, start: 25, end: 28, done: false, hits: [] })
advance(chase)
assert(runner.evading)
while (chase.time < 27.9) advance(chase)
assert(!runner.evading && rival.hp < 100)
assert(Math.hypot(runner.x, runner.z) > 2.65)
