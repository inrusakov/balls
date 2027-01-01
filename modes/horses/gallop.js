export const step = 1 / 120
export const distance = 1000
const carrotInterval = 20
export const boostSeconds = 2.5
export const spells = [
  { name: 'Оглушение', color: '#ffce42', duration: 0.83, speed: 0 },
  { name: 'Мороз', color: '#79edff', duration: 2.1, speed: 0.48 },
  { name: 'Путы', color: '#e4a0ff', duration: 1.55, speed: 0.32 },
]
export const deficit = (gap) => Math.max(0, gap) / (20 + Math.max(0, gap))
export const cooldown = (gap) => 9 - 6.8 * deficit(gap)
export const weight = (gap, behindLeader) => 1 + (0.6 + 14 * deficit(gap)) * Math.exp(-behindLeader / 8)

export function createGallop(names, random = Math.random) {
  const balls = names.map((name, id) => ({
    name,
    id,
    s: 0,
    speed: 0,
    phase: random() * 6.28,
    stride: 0,
    charge: random() * 0.64,
    delay: 0.82 + random() * 0.36,
    ready: null,
    boostUntil: 0,
    effect: null,
    immune: 0,
    pace: 0,
    next: 0,
  }))
  return {
    balls,
    random,
    time: 0,
    finish: [],
    shots: [],
    hits: 0,
    carrots: [],
    nextCarrot: carrotInterval,
    nextCast: 3 + random() * 2,
  }
}

function cast(race, caster, lead, selected) {
  const { balls, time, random, shots } = race
  const gap = lead - caster.s
  const targets = balls.filter((b) => b !== caster && !b.time && b.immune <= time)
  if (!targets.length) return
  const weights = targets.map((b) => weight(gap, lead - b.s))
  let roll = random() * weights.reduce((a, b) => a + b, 0)
  const target = targets.find((b, i) => (roll -= weights[i]) <= 0) || targets.at(-1)
  const spell = selected ?? spells[Math.floor(random() * spells.length)]
  shots.push({ caster, target, spell, start: time, end: time + 0.58 })
  target.immune = time + 0.58 + spell.duration + 1.65
  if (selected) return true
  caster.charge = 0
  caster.ready = null
  caster.delay = 0.82 + random() * 0.36
  race.nextCast = time + 0.75 + random() * 0.46 + 2.5 / balls.length
}
export function runGallop(race, dt) {
  const { balls, random, finish } = race
  const time = (race.time += dt)
  if (time + 1e-9 >= race.nextCarrot) {
    const active = balls.filter((b) => !b.time && b.s < distance)
    if (active.length) {
      const horse = active[Math.floor(random() * active.length)]
      const ahead = Math.min(32, (distance - horse.s) / 2)
      race.carrots.push({ id: horse.id, s: horse.s + ahead, eaten: false })
    }
    race.nextCarrot += carrotInterval
  }
  const lead = balls.reduce((v, b) => (b.time ? v : Math.max(v, b.s)), 0)
  while (race.shots.length && race.shots[0].end <= time) {
    const { target, spell } = race.shots.shift()
    if (!target.time && target.boostUntil <= time) {
      target.effect = spell
      target.until = time + spell.duration
      race.hits++
    }
  }
  let caster
  // With a shared casting interval, large fields lose less time to spells.
  const base = 13.6 + Math.min(1.5, 10 / balls.length)
  for (const b of balls) {
    if (b.time) continue
    if (b.until <= time) b.effect = null
    if (b.next <= time) {
      b.pace = (random() - 0.5) * 2.8
      b.next = time + 1.5 + random() * 2
    }
    const gap = Math.max(0, lead - b.s)
    if (b.stock?.length < 2 || !b.stock) b.charge = Math.min(1, b.charge + dt / (cooldown(gap) * b.delay))
    if (b.stock) {
      if (b.charge === 1 && b.stock.length < 2) {
        b.stock.push({ serial: ++b.serial, spell: spells[Math.floor(random() * 3)] })
        b.charge = 0
        b.delay = 0.82 + random() * 0.36
      }
      const next = b.stock.find((s) => !b.manual || s.used)
      if (next && cast(race, b, lead, next.spell)) b.stock.splice(b.stock.indexOf(next), 1)
    } else if (b.charge === 1) {
      b.ready ??= time + random() * 0.4
      if (
        time >= race.nextCast &&
        time >= b.ready &&
        b.effect?.speed !== 0 &&
        (!caster || b.ready < caster.ready)
      )
        caster = b
    }
    const pace = base + b.pace + 0.55 * Math.sin(time * 1.6 + b.phase) + Math.min(3, gap * 0.072)
    const multiplier = time < b.boostUntil ? 2 : (b.effect?.speed ?? 1)
    b.speed += (pace * multiplier - b.speed) * Math.min(1, dt * 11)
    b.stride += b.speed * dt * 1.13
    b.s += b.speed * dt
    for (const item of race.carrots) {
      if (!item.eaten && item.id === b.id && b.s >= item.s) {
        item.eaten = true
        b.boostUntil = time + boostSeconds
        b.effect = null
        b.immune = Math.max(b.immune, b.boostUntil)
      }
    }
    if (b.s >= distance) {
      b.time = time - (b.s - distance) / b.speed
      b.s = distance
      b.effect = null
      finish.push(b)
      finish.sort((a, b) => a.time - b.time)
    }
  }
  if (caster && !caster.time) {
    // When everyone else is immune, retry without occupying the next turn.
    race.nextCast = time + 0.12
    cast(race, caster, lead)
    if (caster.ready !== null) caster.ready = time + 0.3
  }
}
