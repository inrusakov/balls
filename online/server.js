const runtime = { enabled: false, pages: {} }
const { pages } = runtime
const modes = ['marbles', 'horses', 'arena', 'evolution']
const ttl = 40000
const uuid = () => crypto.randomUUID()
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
function requireThat(ok, error = 'Действие недоступно', status = 400) {
  if (!ok) throw reply({ error }, status)
}
async function hashPin(pin, id) {
  requireThat(typeof pin === 'string' && /^\d{4}$/.test(pin), 'Нужны четыре цифры')
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', iterations: 80000, hash: 'SHA-256', salt: enc.encode(id) },
    key,
    256,
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
function member(r, name, bot = false) {
  requireThat(typeof name === 'string' && name.trim() && name.length <= 22, 'Введите имя до 22 символов')
  requireThat(!r.players.some((p) => p.name.toLowerCase() === name.trim().toLowerCase()), 'Имя занято')
  const p = { name: name.trim(), id: uuid(), bot, seen: Date.now(), key: bot ? null : uuid() }
  r.players.push(p)
  return p
}
function summary(r, now) {
  return {
    id: r.id,
    host: r.players[0].name,
    locked: !!r.pin,
    mode: r.mode,
    count: r.players.filter((p) => p.bot || now - p.seen < ttl).length,
  }
}
function state(r, me, rev, now) {
  return {
    ...summary(r, now),
    rev,
    now,
    you: me.id,
    owner: r.players[0] === me,
    players: r.players.map(({ name, id, bot }) => ({ name, id, bot })),
    game: r.game,
  }
}
async function api(db, q) {
  const op = q?.op
  const sql = (s, ...args) => db.prepare(s).bind(...args)
  const now = Date.now()
  if (op === 'list') {
    const rows = await sql(
      "SELECT data FROM rooms WHERE status='open' AND updated>? ORDER BY updated DESC LIMIT 100",
      now - ttl,
    ).all()
    return reply({
      rooms: rows.results
        .map((row) => JSON.parse(row.data))
        .filter((r) => now - r.players[0].seen < ttl)
        .map((r) => summary(r, now)),
    })
  }
  if (op === 'create') {
    const r = { id: uuid(), mode: 'marbles', players: [], game: null }
    const me = member(r, q.name)
    await sql('DELETE FROM rooms WHERE updated<?', now - 600000).run()
    await sql("INSERT INTO rooms VALUES(?,1,?,'open',?)", r.id, now, JSON.stringify(r)).run()
    return reply({ ...state(r, me, 1, now), key: me.key })
  }
  requireThat(typeof q?.id === 'string')
  // Compare-and-swap prevents a concurrent join, ballot or heartbeat overwriting another.
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await sql('SELECT * FROM rooms WHERE id=?', q.id).first()
    const t = Date.now()
    requireThat(row && row.updated > t - 300000, 'Лобби закрыто', 410)
    const r = JSON.parse(row.data)
    let me = r.players.find((p) => p.key && p.key === q.key)
    const host = r.players[0]
    requireThat(host.seen > t - ttl, 'Создатель вышел', 410)
    if (!r.game) {
      r.players = r.players.filter((p) => p.bot || p.seen > t - ttl)
    }
    const join = op === 'join'
    let error
    if (join) {
      requireThat(!r.game, 'Игра уже началась')
      if (r.pin) {
        requireThat(!(r.until > t), 'Слишком много попыток. Подождите минуту', 429)
        if ((await hashPin(q.pin, r.id)) !== r.pin) {
          error = 'Неверный пароль'
          r.failed = (r.failed || 0) + 1
          if (r.failed >= 5) {
            r.failed = 0
            r.until = t + 60000
          }
        }
      }
      if (!error) {
        me = member(r, q.name)
        r.failed = 0
      }
    } else {
      requireThat(me && r.players.includes(me), 'Вы вышли из лобби', 410)
      if (
        op === 'poll' &&
        t - me.seen < 5500 &&
        r.players.length === JSON.parse(row.data).players.length &&
        !r.players.some((p) => !p.bot && t - p.seen > ttl)
      )
        return reply(q.rev === row.rev ? { unchanged: true, rev: row.rev, now: t } : state(r, me, row.rev, t))
      me.seen = t
      if (op === 'leave' && host === me) {
        await sql('DELETE FROM rooms WHERE id=?', r.id).run()
        return reply({ left: true })
      }
      if (op === 'leave') me.seen = 0
      if (r.game) {
        const g = r.game
        for (const [i, p] of r.players.entries())
          if (!p.bot && p !== host && t - p.seen > ttl) {
            p.bot = true
            p.key = null
            p.absent = true
            g.events.push({ at: t - g.start + 450, player: i, type: 'bot' })
          }
        if (op === 'act') {
          requireThat(q.round === g.round && t >= g.start && t - g.start < 180000, 'Раунд завершён')
          requireThat(r.players.filter((p) => !p.bot).length >= 2)
          requireThat(
            Number.isInteger(q.choice) &&
              q.choice >= 0 &&
              q.choice < (r.mode === 'horses' ? 2 : r.mode === 'marbles' ? 4 : 3),
          )
          requireThat(!me.last || t - me.last >= (r.mode === 'horses' ? 500 : 1500), 'Подождите немного', 429)
          requireThat(g.events.length < 1200, 'Лимит действий')
          me.last = t
          g.events.push({
            at: t - g.start + 450,
            player: r.players.indexOf(me),
            type: 'act',
            choice: q.choice,
            serial: q.serial | 0,
          })
        } else if (op === 'back') {
          requireThat(host === me)
          r.game = null
          r.players = r.players.filter((p) => !p.absent)
        } else requireThat(['poll', 'leave'].includes(op))
      } else if (op === 'leave') r.players = r.players.filter((p) => p !== me)
      else if (op !== 'poll') {
        requireThat(me === host, 'Только для создателя', 403)
        if (op === 'mode') {
          requireThat(modes.includes(q.mode))
          r.mode = q.mode
        } else if (op === 'lock') {
          r.pin = q.pin === '' ? null : await hashPin(q.pin, r.id)
          r.until = r.failed = 0
        } else if (op === 'add') member(r, q.name, true)
        else if (op === 'remove') r.players = r.players.filter((p) => !p.bot || p.id !== q.player)
        else if (op === 'start') {
          requireThat(r.players.length >= 2, 'Добавьте бота или дождитесь друга')
          for (const p of r.players) p.last = 0
          r.game = {
            start: t + 3500,
            seed: crypto.getRandomValues(new Uint32Array(1))[0],
            round: uuid(),
            events: [],
            manual: r.players.map((p) => !p.bot),
          }
        } else requireThat(false)
      }
    }
    requireThat(r.players.length <= 60, 'Лобби заполнено')
    const result = await sql(
      'UPDATE rooms SET data=?,updated=?,status=?,rev=rev+1 WHERE id=? AND rev=?',
      JSON.stringify(r),
      t,
      r.game ? 'running' : 'open',
      r.id,
      row.rev,
    ).run()
    if (!result.meta.changes) continue
    if (error) return reply({ error }, 403)
    if (op === 'leave') return reply({ left: true })
    return reply({ ...state(r, me, row.rev + 1, t), ...(join ? { key: me.key } : {}) })
  }
  return reply({ error: 'Попробуйте ещё раз' }, 409)
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/game.config.js')
      return new Response('export const multiplayer = ' + runtime.enabled + '\n', {
        headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' },
      })
    if (url.pathname !== '/api/room') {
      const path = url.pathname.replace(/index\.html$/, '')
      if (pages[path])
        return new Response(pages[path], {
          headers: { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-cache' },
        })
      if (pages[path + '/']) return Response.redirect(url.origin + path + '/', 302)
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 })
    }
    if (!runtime.enabled && env.localOnline !== true) return reply({ error: 'Мультиплеер выключен' }, 404)
    try {
      requireThat(
        request.method === 'POST' && request.headers.get('content-type')?.startsWith('application/json'),
      )
      const raw = await request.text()
      requireThat(raw.length < 1500)
      return await api(env.DB, JSON.parse(raw))
    } catch (e) {
      if (e instanceof Response) return e
      console.error(e.message)
      return reply({ error: 'Ошибка сервера' }, 500)
    }
  },
}
