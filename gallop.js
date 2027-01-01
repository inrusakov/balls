export const distance = 1000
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
    charge: random() * 0.72,
    effect: null,
    immune: 0,
    pace: 0,
    next: 0,
  }))
  return { balls, random, time: 0, finish: [], shots: [], hits: 0 }
}

function cast(race, caster, lead) {
  const { balls, time, random, shots } = race
  const gap = lead - caster.s
  const targets = balls.filter((b) => b !== caster && !b.time && b.immune <= time)
  if (!targets.length) return
  const weights = targets.map((b) => weight(gap, lead - b.s))
  let roll = random() * weights.reduce((a, b) => a + b, 0)
  const target = targets.find((b, i) => (roll -= weights[i]) <= 0) || targets.at(-1)
  const spell = spells[Math.floor(random() * spells.length)]
  shots.push({ caster, target, spell, start: time, end: time + 0.58 })
  target.immune = time + 0.58 + spell.duration + 1.65
  caster.charge = 0
}
export function runGallop(race, dt) {
  const { balls, random, finish } = race
  const time = (race.time += dt)
  const lead = balls.reduce((v, b) => (b.time ? v : Math.max(v, b.s)), 0)
  while (race.shots.length && race.shots[0].end <= time) {
    const { target, spell } = race.shots.shift()
    if (!target.time) {
      target.effect = spell
      target.until = time + spell.duration
      race.hits++
    }
  }
  for (const b of balls) {
    if (b.time) continue
    if (b.until <= time) b.effect = null
    if (b.next <= time) {
      b.pace = (random() - 0.5) * 2.8
      b.next = time + 1.5 + random() * 2
    }
    const gap = Math.max(0, lead - b.s)
    b.charge = Math.min(1, b.charge + dt / cooldown(gap))
    if (b.charge === 1 && time > 3 && b.effect?.speed !== 0 && time >= (b.retry || 0)) {
      cast(race, b, lead)
      b.retry = time + 0.2 + random() * 0.2
    }
    const pace = 15.6 + b.pace + 0.55 * Math.sin(time * 1.6 + b.phase) + Math.min(3, gap * 0.072)
    b.speed += (pace * (b.effect?.speed ?? 1) - b.speed) * Math.min(1, dt * 11)
    b.stride += b.speed * dt * 1.13
    b.s += b.speed * dt
    if (b.s >= distance) {
      b.time = time - (b.s - distance) / b.speed
      b.s = distance
      b.effect = null
      finish.push(b)
      finish.sort((a, b) => a.time - b.time)
    }
  }
}
