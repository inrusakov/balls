export const phases = [
  { name: 'Злость', effect: 'Метеоритный дождь', color: '#ff654b' },
  { name: 'Доброта', effect: 'Разгон отстающих', color: '#56ffc5' },
  { name: 'Удивление', effect: 'Захват лидера на 1,5 с', color: '#ffce55' },
  { name: 'Пьянь', effect: 'Липкая жижа', color: '#bcff32' },
]
const cycle = [0, 3, 2, 1]
export const puddleWidth = 2.35,
  puddleLength = 3.1

// Candidates are ordered from last to first.
export function chooseTarget(candidates, random = Math.random()) {
  if (candidates.length <= 1 || random >= 0.2) return candidates.at(-1)
  return candidates[Math.floor((random / 0.2) * (candidates.length - 1))]
}

export function clearRoad(map, s) {
  return s > 10 && s < map.length - 8 && !map.sections.some(([a, b]) => s > a - 6 && s < b + 6)
}
function summon(race) {
  const { balls, time, map, phase } = race
  const active = balls.filter((b) => !b.time).sort((a, b) => a.s - b.s)
  if (phase === 1) {
    const target = active.find((b) => b.s < active.at(-1).s && !b.free && !(b.boost > time))
    if (target) return { target, start: time, kind: phase }
    return
  }
  if (phase === 3) {
    const candidates = active.filter((b) => !b.free && clearRoad(map, b.s + 12))
    if (!candidates.length) return
    const b = chooseTarget(candidates, race.random?.())
    const s = b.s + 12
    return {
      start: time,
      kind: phase,
      s,
      x: Math.sign(b.x) * Math.min(Math.abs(b.x), map.width(s) - puddleWidth),
    }
  }
  if (phase === 0) {
    const candidates = active.filter((b) => clearRoad(map, b.s) && clearRoad(map, b.s + 9))
    if (!candidates.length) return
    const b = chooseTarget(candidates, race.random?.())
    const s = b.s + 9
    return { start: time, kind: phase, s, x: Math.sign(b.x) * Math.min(Math.abs(b.x), map.width(s) - 1) }
  }
  const target = active.at(-1)
  if (!target || target.free || target.v < 5 || !clearRoad(map, target.s)) return
  const s = target.s + 3
  if (!clearRoad(map, s) || map.obstacles.some((o) => Math.abs(s - o.s) < (o.arm || 0) + o.r + 3)) return
  return { kind: phase, start: time, target, s }
}

export function updatePhase(race) {
  const { time, balls } = race
  if (time < 4) return
  const round = Math.floor((time - 4) / 15)
  if (round !== race.round) {
    race.round = round
    race.phase = race.decide?.(4) ?? cycle[round % cycle.length]
    race.event = null
    race.next = time
  }
  if (time >= race.next && (time - 4) % 15 < 12.5) {
    race.event = summon(race)
    race.next = time + (race.event ? 3.5 : 0.25)
  }
  const e = race.event
  if (!e) return
  const age = time - e.start
  if (e.kind === 3) {
    e.hit = age >= 0.9
    if (age >= 3.45) race.event = null
    return
  }
  if (e.kind === 2) {
    const b = e.target
    if (e.hit) {
      if (time >= e.release) {
        b.v = e.speed
        race.event = null
      }
      return
    }
    const edge = race.map.width(e.s) - 1.15
    e.x = Math.min(edge, Math.max(-edge, b.x))
    if (b.s >= e.s) {
      e.hit = true
      e.release = time + 1.5
      e.speed = b.v
      b.x = e.x
      b.s = e.s
      b.v = b.u = 0
    } else if (age > 0.7) race.event = null
    return
  }
  if (age >= 0.9 && !e.hit) {
    e.hit = true
    if (e.kind === 0) {
      for (const b of balls) {
        if (!b.time && Math.hypot(b.x - e.x, b.s - e.s) < 4.8) {
          b.v = -13
          b.u += Math.sign(b.x - e.x) * 4
          b.stun = time + 0.45
        }
      }
    } else if (!e.target.time) e.target.boost = time + 2.6
  }
  if (age > 1.5) race.event = null
}
