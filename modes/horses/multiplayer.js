import { spells } from './gallop.js'
export function attach(race, { multiplayer = false, manual = [] } = {}) {
  if (multiplayer !== true || manual.filter(Boolean).length < 2) return null
  for (const b of race.balls) Object.assign(b, { stock: [], serial: 0, manual: !!manual[b.id] })
  race.castTurn = (b, charge, cast) => {
    if (b.stock.length < 2) b.charge = Math.min(1, b.charge + charge)
    if (b.charge === 1 && b.stock.length < 2) {
      b.stock.push({ serial: ++b.serial, spell: spells[Math.floor(race.random() * spells.length)] })
      b.charge = 0
      b.delay = 0.82 + race.random() * 0.36
    }
    const next = b.stock.find((s) => !b.manual || s.used)
    if (next && cast(next.spell)) b.stock.splice(b.stock.indexOf(next), 1)
  }
  return {
    late: () => true,
    act(e) {
      const b = race.balls[e.player]
      if (!b?.manual) return
      const item = b.stock.find((i) => i.serial === e.serial)
      if (item) item.used = true
    },
    bot(i) {
      race.balls[i].manual = false
      if (race.balls.filter((b) => b.manual).length < 2) for (const b of race.balls) b.manual = false
    },
    panel(i) {
      const b = race.balls[i]
      if (!b?.manual || b.time) return null
      return {
        title: 'Заклинания · ' + b.stock.length + '/2',
        cooldown: 600,
        choices: [0, 1].map((k) => {
          const item = b.stock[k]
          return {
            symbol: item?.spell.name ?? 'Заряд',
            label: item?.used
              ? 'В очереди'
              : (item?.spell.name ??
                (k === b.stock.length ? 'Заряд ' + Math.floor(b.charge * 100) + '%' : 'Пусто')),
            serial: item?.serial,
            disabled: !item || !!item.used,
          }
        }),
      }
    },
  }
}
