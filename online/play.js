import { icon } from './icons.js'
import { phases } from '../modes/marbles/phases.js'
const options = {
  marbles: phases.map((p) => p.name),
  arena: ['Стрелы', 'Молния', 'Землетрясение'],
  evolution: ['Коготь', 'Пластина', 'Пластырь'],
}
export function session(room, send) {
  let { seed, manual, start } = room.game
  manual = [...manual]
  const multi = () => manual.filter(Boolean).length > 1
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const me = room.players.findIndex((p) => p.id === room.you)
  const horses = room.mode === 'horses'
  let index = 0,
    turn = 0,
    until = 0,
    last = '',
    sample,
    clock,
    offset = 0,
    best = Infinity,
    applied = 0,
    rewind = false
  const initialManual = [...manual]
  const votes = [0, 0, 0, 0]
  function decide(n) {
    // One automatic ballot per bot. Ties use the shared game seed.
    for (const human of manual) if (!human) votes[Math.floor(random() * n)]++
    const best = Math.max(...votes.slice(0, n))
    const tied = votes.slice(0, n).flatMap((v, i) => (v === best ? [i] : []))
    votes.fill(0)
    turn++
    return tied[Math.floor(random() * tied.length)]
  }
  return {
    update(next, latency = 0) {
      // Only replay if an input arrived after its effect was already simulated.
      const events = next.game.events
      for (let i = room.game.events.length; i < events.length; i++) {
        const e = events[i]
        if (e.at <= applied && (horses || e.type === 'bot' || e.serial < turn)) rewind = true
      }
      room = next
      const now = performance.now()
      best = Math.min(best, latency)
      if (latency <= best + 80) offset = room.now - start + latency - now
      if (clock == null) {
        sample = now
        clock = now + offset
      }
    },
    time(now = performance.now()) {
      const elapsed = Math.max(0, now - sample)
      sample = now
      // Local frames keep advancing between packets. Correct clock drift at up to 5%.
      const drift = now + offset - clock - elapsed
      clock += elapsed + Math.max(-elapsed * 0.05, Math.min(elapsed * 0.05, drift))
      return clock / 1000
    },
    repair(mode, r) {
      if (!rewind) return r
      rewind = false
      seed = room.game.seed
      manual = [...initialManual]
      applied = index = turn = 0
      votes.fill(0)
      last = ''
      const copy = this.create(
        mode,
        r.balls.map((b) => b.name),
      )
      if (r.camera) copy.camera = r.camera
      return copy
    },
    confirmed(r) {
      return !multi() || room.now - start + 450 >= r.time * 1000
    },
    create(mode, names) {
      const race = mode.create(names, random, multi() ? 1.2 : undefined)
      if (horses)
        for (const b of race.balls)
          Object.assign(b, { stock: [], serial: 0, manual: multi() && manual[b.id] })
      else if (multi()) race.decide = decide
      return race
    },
    before(r) {
      applied = r.time * 1000
      const { events } = room.game
      while (events[index]?.at <= r.time * 1000) {
        const e = events[index++]
        if (e.type === 'bot') {
          manual[e.player] = false
          if (horses) for (const b of r.balls) b.manual = multi() && manual[b.id]
          if (!multi()) {
            votes.fill(0)
            delete r.decide
          }
        } else if (horses) {
          const item = r.balls[e.player].stock.find((i) => i.serial === e.serial)
          if (item) item.used = true
        } else if (e.serial === turn) votes[e.choice]++
      }
    },
    ui(r) {
      const box = document.getElementById('actions')
      const b = r.balls[me]
      const deadline =
        room.mode === 'arena'
          ? [25, 49][turn]
          : room.mode === 'evolution'
            ? [12, 28, 44][turn]
            : 4 + 15 * turn
      const hide = !multi() || r.time <= 0 || r.won != null || (horses ? !!b.time : deadline == null)
      if (box.hidden !== hide) box.hidden = hide
      if (hide) return
      const locked = performance.now() < until
      const labels = horses
        ? [0, 1].map((i) =>
            b.stock[i]?.used
              ? 'В очереди'
              : (b.stock[i]?.spell.name ??
                (i === b.stock.length ? 'Заряд ' + Math.floor(b.charge * 100) + '%' : 'Пусто')),
          )
        : options[room.mode].map((s, i) => s + ' · ' + votes[i])
      const title = horses
        ? 'Заклинания · ' + b.stock.length + '/2'
        : { arena: 'Приказ', evolution: 'Усиление', marbles: 'Фаза' }[room.mode] +
          ' через ' +
          Math.ceil(deadline - r.time) +
          ' с'
      const key = title + labels.join() + locked + (deadline - r.time < 0.55) + turn + (b.serial || 0)
      if (key === last) return
      last = key
      const caption = box.firstElementChild ?? document.createElement('span')
      caption.textContent = title
      if (!caption.parentNode) box.append(caption)
      labels.forEach((s, choice) => {
        const btn = box.children[choice + 1] ?? document.createElement('button')
        const symbol = horses ? (b.stock[choice]?.spell.name ?? 'Заряд') : options[room.mode][choice]
        if (btn.dataset.symbol !== symbol) {
          btn.dataset.symbol = symbol
          btn.replaceChildren(icon(symbol), document.createTextNode(s))
        } else btn.lastChild.data = s
        btn.setAttribute('aria-label', s)
        const item = b.stock?.[choice]
        btn.disabled = locked || (horses ? !item || item.used : deadline - r.time < 0.55)
        btn.onclick = () => {
          if (performance.now() < until) return
          until = performance.now() + (horses ? 600 : 1600)
          send('act', { choice, round: room.game.round, serial: item?.serial ?? turn })
        }
        if (!btn.parentNode) box.append(btn)
      })
    },
  }
}
