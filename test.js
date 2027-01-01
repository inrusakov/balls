import { maps, movingX } from './maps.js'
import assert from 'node:assert/strict'
import { chooseTarget, clearRoad, updatePhase } from './phases.js'
import { simulateFree, enter, slot, thickness } from './free.js'
import { createRace, advance, step, radius } from './race.js'
for (const n of [2, 4, 6, 12, 30]) {
  const times = []
  for (let i = 0; i < 5; i++) {
    const race = createRace(
      Array.from({ length: n }, (_, j) => String(j)),
      maps[0],
    )
    while (race.finish.length < n && race.time < 220) advance(race)
    assert.equal(new Set(race.finish).size, n)
    for (const [j, b] of race.finish.entries()) {
      assert(b.s >= race.map.length && b.time <= race.time + step)
      if (j) assert(b.time >= race.finish[j - 1].time)
    }
    times.push(Math.round(race.time))
  }
  const average = times.reduce((a, b) => a + b) / times.length
  assert(average > 60 && average < 95)
  console.log(n, times)
}

// Check the painted rectangle independently of the contact solver on every bend.
const map = maps[0]
const race = createRace(
  Array.from({ length: 24 }, (_, i) => String(i)),
  map,
  false,
)
for (const b of race.balls) b.phase = b.id * 2.4
const bars = map.obstacles.filter((o) => o.arm)
const hits = new Set()
const slitPasses = new Set()
const turns = map.funnels.map(() => race.balls.map(() => ({ angle: null, total: 0 })))
const exits = map.funnels.map(() => new Set())
let slowed = 0
const branches = map.forks.map(() => new Set())
const crossed = map.wheels.map(() => new Set())
assert.equal(crossed.length, 1)
const passed = map.disks.map(() => new Set())
let captures = 0,
  boosts = 0,
  impacts = 0
const effects = new Set()
while (race.finish.length < race.balls.length && race.time < 220) {
  advance(race)
  const e = race.event
  if (e && !effects.has(e) && e.hit) {
    effects.add(e)
    if (e.kind === 2) {
      assert(clearRoad(map, e.s))
      assert(map.width(e.s) - Math.abs(e.x) >= 1.149)
      assert(map.obstacles.every((o) => Math.abs(o.s - e.s) >= (o.arm || 0) + o.r + 3))
      assert.equal(e.target.s, e.s)
      captures++
    }
    if (e.kind === 1 && e.target.boost > race.time) boosts++
    if (e.kind === 0 && race.balls.some((b) => b.stun > race.time && b.v < 0)) impacts++
  }
  for (const ball of race.balls) {
    for (const [i, wheel] of map.wheels.entries()) {
      const ds = ball.s - wheel.s
      if (Math.abs(ds) > wheel.depth / 2) continue
      const a = wheel.phase + race.time * wheel.speed
      const x = ball.x * Math.cos(a) + (radius - wheel.height - 0.105 * ds) * Math.sin(a)
      assert(Math.abs(x) + radius <= wheel.gap / 2 + 1e-6, 'ball outside wheel slit')
      if (ball.old < wheel.s && ds >= 0) crossed[i].add(ball.id)
    }
    if (ball.slow) slowed++
    if (ball.free) {
      const { pos, section } = ball.free
      if (section.hole) {
        const index = map.funnels.indexOf(section)
        if (pos.y < -section.depth) {
          exits[index].add(ball.id)
          assert(Math.hypot(pos.x, pos.z) <= section.hole + 0.01)
        } else {
          const stat = turns[index][ball.id]
          const angle = Math.atan2(pos.x, pos.z)
          const delta = angle - (stat.angle ?? angle)
          stat.total += Math.atan2(Math.sin(delta), Math.cos(delta)) / (2 * Math.PI)
          stat.angle = angle
        }
      } else
        for (const disk of section.disks) {
          const y = pos.y + disk.s - section.start
          if (y > 0 || y < -thickness) continue
          const a = Math.atan2(pos.x, pos.z) - disk.phase - race.time * disk.speed
          const angle = Math.abs(Math.asin(Math.sin(1.5 * a))) / 1.5
          const clearance = Math.hypot(pos.x, pos.z) * Math.sin(slot / 2 - angle)
          assert(clearance >= radius - 0.003, 'ball outside rotating slot')
          passed[map.disks.indexOf(disk)].add(ball.id)
        }
    }
    for (const [i, start] of map.forks.entries()) {
      if (ball.s >= start + 44 && ball.old < start + 44) {
        assert(ball.lane * ball.x >= radius)
        branches[i].add(ball.lane)
      }
    }
  }
  for (const bar of bars) {
    const c = Math.cos(bar.speed * race.time),
      h = Math.sin(bar.speed * race.time)
    for (const ball of race.balls) {
      const ds = ball.s - bar.s
      if (Math.abs(ds) > bar.arm + radius + bar.r) continue
      const dx = map.center(ball.s) + ball.x - map.center(bar.s) - bar.x
      const along = Math.abs(c * dx + h * ds)
      const across = Math.abs(c * ds - h * dx)
      let endDistance = Math.max(0, along - bar.arm)
      if (bar.gap && along > bar.gap[0] && along < bar.gap[1]) {
        endDistance = Math.min(along - bar.gap[0], bar.gap[1] - along)
        if (across < 0.1) slitPasses.add(bar)
      }
      const gap = Math.hypot(endDistance, Math.max(0, across - bar.r))
      assert(gap >= radius - 0.003, `Spinner at ${bar.s} overlapped ball ${ball.id} at ${race.time}s`)
      if (gap < radius + 0.001) hits.add(bar)
    }
  }
}
assert.equal(race.finish.length, race.balls.length)
assert.equal(hits.size, bars.length)
assert.equal(slitPasses.size, 1)
for (const ids of exits) assert.equal(ids.size, race.balls.length)
for (const group of turns) assert(group.reduce((sum, t) => sum + Math.abs(t.total), 0) > 3 * group.length)
assert(slowed > 0)
for (const sides of branches) assert.equal(sides.size, 2)
for (const ids of [...passed, ...crossed]) assert.equal(ids.size, race.balls.length)
assert(captures > 0 && boosts > 0 && impacts > 0)
console.log({ captures, boosts, impacts })

// A head-on collision must transfer momentum on both surfaces.
for (const section of map.freeSections) {
  const pair = createRace(['A', 'B'], map, false).balls
  for (const [i, b] of pair.entries()) {
    const side = i ? 1 : -1
    enter(b, section)
    b.free.pos.set(side * 0.65, 1, 5)
    b.free.vel.set(-side * 3, 0, 0)
  }
  simulateFree(pair, 0, step)
  assert(pair[0].free.vel.x < 0 && pair[1].free.vel.x > 0)
}
const choices = [0, 0, 0]
for (let i = 0; i < 1000; i++) choices[chooseTarget([0, 1, 2], (i + 0.5) / 1000)]++
assert.deepEqual(choices, [100, 100, 800])
assert.equal(chooseTarget([1], 0), 1)
const closePack = { time: 49, balls: [{ s: 21 }, { s: 20 }, { s: 20.5 }] }
updatePhase(closePack)
assert.equal(closePack.event.target, closePack.balls[1])
const slick = createRace(['A', 'B'], map, false)
slick.time = 21
slick.phase = 3
slick.next = 24
slick.event = { s: 13, x: 0, start: 20, kind: 3 }
for (const [i, b] of slick.balls.entries()) Object.assign(b, { x: i * 4, s: 11, v: 12 })
for (let i = 0; i < 48; i++) advance(slick)
assert(slick.balls[0].v < slick.balls[1].v * 0.35)

const trap = createRace(['Second', 'First'], map, false)
trap.time = 34
const [second, first] = trap.balls
Object.assign(first, { s: 17, x: 0, v: 13 })
Object.assign(second, { s: 15, x: 3, v: 13 })
advance(trap)
assert.equal(trap.event.target, first)
assert(trap.event.s > first.s)
for (let i = 0; i < 60 && !trap.event.hit; i++) advance(trap)
assert(trap.event.hit)
const caught = trap.time
const spot = first.s
while (trap.event && trap.time < caught + 2) {
  assert.equal(first.s, spot)
  assert.equal(first.v, 0)
  advance(trap)
}
assert(Math.abs(trap.time - caught - 1.5) <= step + 1e-8)
assert(first.s > spot && second.s > first.s)

for (const name of new Set(map.stages.map((stage) => stage.name)))
  assert(map.stages.filter((stage) => stage.name === name).length === 1)
for (const group of [map.forks, map.drops, map.funnels, map.wheels, map.bigBars]) assert(group.length === 1)

function probe(x, s) {
  const trial = createRace(['A'], map, false)
  const ball = trial.balls[0]
  Object.assign(ball, { x, s, v: 12, phase: 0 })
  advance(trial)
  return ball
}
for (const pad of map.pads) {
  assert(probe(pad.x, pad.s).v >= 24)
  assert(probe(pad.x > 0 ? -4 : 4, pad.s).v < 14)
}
for (const o of map.obstacles.filter((o) => o.travel || o.bumper)) {
  const x = o.travel ? movingX(o, step) : o.x
  const b = probe(x, o.s - radius - o.r)
  assert(b.v < (o.bumper ? -12 : 0))
  assert(Math.hypot(b.x - x, b.s - o.s) >= radius + o.r - 1e-6)
}

// Check both rails and the centerline, excluding intentional gaps at free falls.
for (const side of [-1, 0, 1]) {
  const x = (s) => map.center(s) + side * (map.width(s) + map.split(s))
  for (let i = 1; i < map.length * 10; i++) {
    const s = i / 10
    if (map.freeSections.some((f) => s >= f.start && s <= f.landing)) continue
    const before = (x(s) - x(s - 0.1)) * 10
    const after = (x(s + 0.1) - x(s)) * 10
    assert(Math.abs(before) < 0.8, `Steep lateral bend at ${s}`)
    assert(Math.abs(after - before) < 0.025, `Rail corner at ${s}`)
  }
}

// A continuous rail can still make a tight S-turn. Bound the total heading
// change over ten units, including the inner and outer rails of both loops.
for (const side of [-1, 1]) {
  for (const outer of [false, true]) {
    const x = (s) => side * (map.split(s) + (outer ? map.width(s) : 0))
    const heading = (s, offset = x) => (Math.atan((offset(s + 0.25) - offset(s - 0.25)) * 2) * 180) / Math.PI
    const rail = (s) => map.center(s) + x(s)
    for (let s = 0; s <= map.length; s += 0.5) {
      if (map.freeSections.some((f) => s >= f.start - 5.25 && s <= f.landing + 5.25)) continue
      const fork = map.forks.some((a) => s >= a - 6 && s <= a + map.forkLength + 6)
      assert(Math.abs(heading(s)) < (fork ? 21 : 14), `Excessive lateral slope at ${s}`)
      assert(Math.abs(heading(s, rail)) < (fork ? 23 : 18))
      assert(Math.abs(heading(s + 5, rail) - heading(s - 5, rail)) < (fork ? 17 : 12))
      const turn = Math.abs(heading(s + 5) - heading(s - 5))
      assert(turn < (fork ? 16 : 10), `Tight bend at ${s}`)
    }
  }
}

// Check the global sweep independently of lane divergence and deck width.
for (const section of map.freeSections) assert.equal(map.center(section.start), map.center(section.landing))
assert(Math.abs(map.center(458) - map.center(431)) > 3)
let reversals = 0,
  direction = 0
for (let i = 0; i <= map.length * 10; i++) {
  const s = i / 10
  const slope = (map.center(s + 0.1) - map.center(s)) * 10
  const previous = (map.center(s) - map.center(s - 0.1)) * 10
  assert(Math.abs(slope) < 0.24 && Math.abs(slope - previous) < 0.0007)
  if (Math.abs(slope) > 0.01 && direction !== Math.sign(slope)) {
    if (direction) reversals++
    direction = Math.sign(slope)
  }
  if (!map.forks.some((a) => s > a && s < a + map.forkLength)) assert.equal(map.split(s), 0)
}
assert(reversals === 3)
for (const start of map.forks) {
  const trial = createRace(['Center'], map, false)
  const b = trial.balls[0]
  Object.assign(b, { s: start - 0.02, v: 13, x: 0, phase: 0 })
  let last = map.center(b.s) + b.x
  for (let i = 0; i < 180 && b.s < start + 14; i++) {
    advance(trial)
    const worldX = map.center(b.s) + b.x + Math.sign(b.x) * map.split(b.s)
    assert(Math.abs(worldX - last) < 0.08, 'Sudden sideways jump at lane entry')
    last = worldX
  }
  assert(b.s >= start + 14 && Math.abs(b.x) >= radius)
}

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
      assert.equal(r.carrots.length, Math.floor((r.time + 1e-9) / 20))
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
snack.time = 20 - step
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
