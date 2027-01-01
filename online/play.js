import { icon } from './icons.js'
export function session(room, send, config) {
  if (config?.multiplayer !== true) return null
  let { seed, manual, start } = room.game
  manual = [...manual]
  const multi = () => manual.filter(Boolean).length > 1
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const me = room.players.findIndex((p) => p.id === room.you)
  let controls
  let index = 0,
    until = 0,
    last = '',
    sample,
    clock,
    offset = 0,
    best = Infinity,
    applied = 0,
    rewind = false
  const initialManual = [...manual]
  return {
    update(next, latency = 0) {
      // Only replay if an input arrived after its effect was already simulated.
      const events = next.game.events
      for (let i = room.game.events.length; i < events.length; i++) {
        const e = events[i]
        if (e.at <= applied && (e.type === 'bot' || controls?.late(e))) rewind = true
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
    frame(mode, race) {
      return { time: this.time(), race: this.repair(mode, race) }
    },
    repair(mode, r) {
      if (!rewind) return r
      rewind = false
      seed = room.game.seed
      manual = [...initialManual]
      applied = index = 0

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
      controls = mode.attach(race, { multiplayer: config.multiplayer, manual })
      return race
    },
    before(r) {
      applied = r.time * 1000
      const { events } = room.game
      while (events[index]?.at <= r.time * 1000) {
        const e = events[index++]
        if (e.type === 'bot') {
          manual[e.player] = false
          controls?.bot(e.player)
        } else controls?.act(e)
      }
    },
    ui(r) {
      const box = document.getElementById('actions')
      const panel = multi() && r.time > 0 ? controls?.panel(me) : null
      if (box.hidden !== !panel) box.hidden = !panel
      if (!panel) return
      const locked = performance.now() < until
      const { choices, title, cooldown } = panel
      const key = title + choices.map((c) => c.label + c.serial + c.disabled).join() + locked
      if (key === last) return
      last = key
      const caption = box.firstElementChild ?? document.createElement('span')
      caption.textContent = title
      if (!caption.parentNode) box.append(caption)
      choices.forEach(({ label: s, symbol, serial, disabled }, choice) => {
        const btn = box.children[choice + 1] ?? document.createElement('button')
        if (btn.dataset.symbol !== symbol) {
          btn.dataset.symbol = symbol
          btn.replaceChildren(icon(symbol), document.createTextNode(s))
        } else btn.lastChild.data = s
        btn.setAttribute('aria-label', s)
        btn.disabled = locked || disabled
        btn.onclick = () => {
          if (performance.now() < until) return
          until = performance.now() + cooldown
          send('act', { choice, round: room.game.round, serial })
        }
        if (!btn.parentNode) box.append(btn)
      })
    },
  }
}
