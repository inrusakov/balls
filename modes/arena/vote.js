// Shared voting logic, copied into standalone projects by sync-ui.js.
export function ballot({ options, title, deadline }) {
  return function attach(race, { multiplayer = false, manual = [] } = {}) {
    if (multiplayer !== true || manual.filter(Boolean).length < 2) return null
    const players = [...manual]
    const counts = options.map(() => 0)
    let turn = 0
    race.decide = (n) => {
      if (n !== options.length) throw Error('Vote options do not match simulation')
      for (const human of players) if (!human) counts[Math.floor(race.random() * n)]++
      const best = Math.max(...counts)
      const tied = counts.flatMap((v, i) => (v === best ? [i] : []))
      counts.fill(0)
      turn++
      return tied[Math.floor(race.random() * tied.length)]
    }
    return {
      late: (e) => e.serial < turn,
      act(e) {
        if (players[e.player] && e.serial === turn && Number.isInteger(e.choice) && options[e.choice])
          counts[e.choice]++
      },
      bot(i) {
        players[i] = false
        if (players.filter(Boolean).length < 2) delete race.decide
      },
      panel() {
        const end = deadline(turn)
        if (end == null || race.won != null || players.filter(Boolean).length < 2) return null
        return {
          title: title + ' через ' + Math.max(0, Math.ceil(end - race.time)) + ' с',
          cooldown: 1600,
          choices: options.map((symbol, i) => ({
            symbol,
            label: symbol + ' · ' + counts[i],
            serial: turn,
            disabled: end - race.time < 0.55,
          })),
        }
      },
    }
  }
}
