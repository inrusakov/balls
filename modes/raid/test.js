import assert from 'node:assert/strict'
import { create, advance, step, defenses, keep, castleX } from './engine.js'
assert.throws(() => create([]))
assert.deepEqual(defenses.map((d) => d.x), [1980, 1680, 1380, 1080, 780, 480])
const route = defenses.reduce((sum, d) => sum + d.hp, 0)
let sawLeadChange = false
function run(n, seed = 123) {
  const r = create(
    Array.from({ length: n }, (_, i) => 'Отряд ' + i),
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  )
  const w = r.wave
  assert.equal(w.units.length, n * 6)
  assert.equal(w.total, n * keep)
  const scroll = r.balls.map((b) => b.scroll)
  let leader,
    events = new Set()
  for (let tick = 0; !r.finish.length; tick++) {
    assert(tick < 180 / step)
    advance(r)
    if (!tick) assert(w.units.every((u) => u.moving))
    if (tick === 190) assert(w.queen.fire > 0 && w.damage === 0)
    if (tick === 600) assert(r.balls.every((b) => b.damage > 0))
    if (w.t > 10 && leader !== r.ranking[0]) {
      if (n === 4 && leader) sawLeadChange = true
      leader = r.ranking[0]
    }
    if (tick % 30 === 0) {
      if (r.balls.some((b) => b.boost)) events.add('rally')
      for (const s of w.shots) events.add(s.arrow ? 'arrow' : s.origin ? 'tower' : 'queen')
      const castleDamage = r.balls.reduce((sum, b) => {
        assert(b.scroll <= scroll[b.id] && b.scroll >= 0)
        scroll[b.id] = b.scroll
        if (b.stage < defenses.length && b.hp < defenses[b.stage].hp)
          assert(defenses[b.stage].x - b.scroll > castleX)
        assert.equal(b.units.length, 6 + b.stage)
        const line = b.units.slice().sort((a, b) => a.offset - b.offset)
        const priority = (u) => (u.kind === 'bow' ? 2 : 0) + (u.elite ? 0 : 1)
        for (const [i, u] of line.entries()) {
          assert.equal(u.offset, i * 37)
          if (i) assert(priority(line[i - 1]) <= priority(u))
        }
        if (b.stage === defenses.length) return sum + b.damage - route
        const cleared = defenses.slice(0, b.stage + 1).reduce((total, d) => total + d.hp, 0)
        assert.equal(b.damage, cleared - b.hp)
        return sum
      }, 0)
      assert.equal(castleDamage, w.damage)
      if (w.damage < w.total) assert.equal(r.finish.length, 0)
      r.ranking.forEach((b, i) => {
        assert.equal(b.rank, i + 1)
        if (i) assert(r.ranking[i - 1].damage >= b.damage)
      })
    }
  }
  assert.equal(r.finish.length, n)
  assert.equal(w.damage, w.total)
  assert(r.balls.some((b) => b.stage === defenses.length && b.scroll === 0))
  assert.equal(w.units.length, r.balls.reduce((sum, b) => sum + 6 + b.stage, 0))
  for (const b of r.balls) {
    for (const u of b.units.slice(6)) {
      const base = b.units.find((v) => v.kind === u.kind)
      assert(u.elite && u.row === b.id && u.max > base.max && u.power > base.power)
      assert(w.units.includes(u))
      assert(u.walk > 0)
    }
  }
  if (n === 4) {
    for (let i = 6; i < 6 + defenses.length; i++) assert.equal(new Set(r.balls.map(b => b.units[i].kind)).size, 4)
  }
  assert.equal(w.elapsed, r.time)
  assert.deepEqual(r.finish, r.ranking)
  assert.equal(
    r.finish.reduce((sum, b) => sum + b.damage, 0),
    w.total + r.balls.reduce((sum, b) => {
      const remaining = b.hp + defenses.slice(b.stage + 1).reduce((hp, d) => hp + d.hp, 0)
      return sum + route - remaining
    }, 0),
  )
  if (n === 4) {
    assert.deepEqual(events, new Set(['queen', 'tower', 'arrow', 'rally']))
  }
  return r.finish.map((b) => [b.id, b.damage])
}
for (const n of [1, 2, 4, 12, 60]) run(n)
assert.deepEqual(run(4), run(4))
assert.notDeepEqual(run(4), run(4, 456))
assert(sawLeadChange, 'Expected a lead change across the four-player simulations')
// Sample the full targeting interval with one depleted and one empty row.
function targets(scores, samples, depleted = true) {
  const counts = [0, 0, 0, 0]
  for (let i = 0; i < samples; i++) {
    const r = create(['A', 'B', 'C', 'D'], () => 0.5)
    if (depleted) for (const u of r.wave.units.slice(1, 12)) Object.assign(u, { hp: 0, fell: 0 })
    for (const b of r.balls) b.damage = scores[b.id]
    r.ranking.sort((a, b) => b.damage - a.damage)
    r.wave.queen.next = 0
    r.random = () => (i + 0.5) / samples
    advance(r)
    counts[r.wave.queen.row]++
    const reload = r.wave.queen.next - r.time
    assert(reload >= 2.2 && reload <= 4.4)
  }
  return counts
}
assert.deepEqual(targets([10, 20, 40, 30], 510, false), [100, 100, 175, 135])
assert.deepEqual(targets([10, 0, 10, 0], 450), [175, 0, 175, 100])
assert.deepEqual(targets([0, 10, 0, 0], 300), [100, 0, 100, 100])
assert.deepEqual(targets([0, 0, 0, 0], 300), [100, 0, 100, 100])

// Reverse the roster to verify targeting follows position, not spawn order.
const aims = [0, 0, 0, 0, 0, 0]
for (let i = 0; i < 650; i++) {
  const r = create(['A'], () => 0.5)
  const units = r.balls[0].units
  for (const u of units) u.x = defenses[0].x + 35 + u.offset
  units.reverse()
  r.wave.queen.next = 0
  let draws = 0
  r.random = () => ++draws === 2 ? (i + 0.5) / 650 : 0.5
  advance(r)
  aims[r.wave.units.findIndex((u) => u.x === r.wave.queen.target)]++
}
assert.deepEqual(aims, [125, 125, 100, 100, 100, 100])
for (const origin of [null, defenses[0].x]) {
  const r = create(['A'], () => 0.5)
  const u = r.wave.units[0]
  u.x = defenses[0].x + 35
  r.wave.shots.push({ origin, row: 0, x: u.x, end: 0 })
  advance(r)
  assert.equal(u.max - u.hp, origin ? 115 : 125)
}

// Overkill on the last simultaneous hit must not inflate the scoreboard.
const tie = create(['А', 'Б'], () => 0.5)
for (const b of tie.balls) Object.assign(b, { stage: defenses.length, damage: route })
for (const u of tie.wave.units) Object.assign(u, { x: castleX + 35 + u.offset, ready: 0 })
tie.wave.damage = tie.wave.total - 10
advance(tie)
assert.equal(tie.wave.damage, tie.wave.total)
assert.deepEqual(tie.balls.map((b) => b.damage), [route + 5, route + 5])
assert.equal(tie.finish.length, 0)
console.log('Concurrent siege OK')
