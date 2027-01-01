import { icon } from './icons.js'
import { session } from './play.js'
const $ = (id) => document.getElementById(id)
function button(text, click) {
  const node = document.createElement('button')
  node.type = 'button'
  node.textContent = text
  node.onclick = click
  return node
}
export function lobby(modes, app) {
  let auth = JSON.parse(sessionStorage.getItem('seat') || 'null'),
    room,
    game,
    signature,
    timeout,
    pending
  const main = document.querySelector('main'),
    start = document.querySelector('#setup .primary')
  function screen(page) {
    $('gate').hidden = page !== 'gate'
    $('browse').hidden = page !== 'browse'
    main.hidden = page !== 'room'
    document.querySelector('header').hidden = !['room', 'game'].includes(page)
  }
  function notify(msg) {
    if ($('prompt').open) {
      $('issue').textContent = msg
      return
    }
    $('toast').hidden = false
    $('toast').textContent = msg
    clearTimeout(timeout)
    timeout = setTimeout(() => ($('toast').hidden = true), 3500)
  }
  function clear() {
    auth = room = game = signature = null
    sessionStorage.removeItem('seat')
    app.reset()
    $('prompt').close()
    screen('gate')
  }
  let lastList,
    listRequest = 0
  function showRooms(rows) {
    if ($('browse').hidden) return
    const snapshot = JSON.stringify(rows)
    if (snapshot === lastList) return
    lastList = snapshot
    $('rooms').replaceChildren(
      ...rows.map((r) => {
        const title = $(r.mode).querySelector('strong').textContent
        return button((r.locked ? '🔒 ' : '') + r.host + ' · ' + title + ' · ' + r.count, () =>
          ask('join', r),
        )
      }),
    )
    if (!rows.length) $('rooms').textContent = 'Пока нет лобби. Создайте первое!'
  }
  async function send(op, args = {}) {
    const previous = auth
    const sent = performance.now()
    const request = op === 'list' ? ++listRequest : null
    try {
      const res = await fetch('/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op, ...auth, ...args, rev: op === 'poll' ? room?.rev : undefined }),
        signal: globalThis.AbortSignal?.timeout?.(10000),
      })
      const data = await res.json()
      if (previous !== auth || (request && request !== listRequest)) return
      if (!res.ok) {
        if (res.status === 410 && auth) clear()
        notify(data.error)
        return
      }
      const latency = (performance.now() - sent) / 2
      if (data.unchanged) {
        if (room?.rev === data.rev && data.now > room.now) {
          room.now = data.now
          game?.update(room, latency)
        }
        return
      }
      if (data.rooms) return showRooms(data.rooms)
      if (data.left) return clear()
      if (data.key) {
        auth = { key: data.key, id: data.id }
        sessionStorage.setItem('seat', JSON.stringify(auth))
      }
      if (room && (data.rev < room.rev || (data.now < room.now && data.rev === room.rev))) return true
      const fresh = room?.game?.round !== data.game?.round
      room = data
      if (data.game) {
        if (fresh) {
          app.reset()
          screen('room')
          app.choose(modes.find((m) => m.id === data.mode))
          game = session(data, send)
          game.update(data, latency)
          $('actions').replaceChildren()
          $('actions').hidden = true
          app.begin(
            game,
            data.players.map((p) => p.name),
          )
          $('stop').textContent = data.owner ? 'Завершить для всех' : 'Выйти из игры'
          $('back').textContent = data.owner ? 'Вернуться в лобби' : 'Выйти из лобби'
          $('repeat').hidden = true
          if (!document.body.classList.contains('running')) $('error').append(button('Назад', quit))
        } else game.update(data, latency)
      } else {
        if (game) {
          app.reset()
          game = null
          signature = null
        }
        screen('room')
        const key = JSON.stringify([data.players, data.locked, data.mode])
        if (key !== signature) {
          draw(data)
          signature = key
        }
      }
      return true
    } catch (err) {
      console.error(err)
      notify('Нет связи с лобби. Повторите попытку.')
    }
  }
  function draw(r) {
    const mode = modes.find((m) => m.id === r.mode)
    app.choose(mode)
    for (const m of modes) $(m.id).disabled = !r.owner
    $('count').textContent = r.players.length
    $('members').replaceChildren(
      ...r.players.map((p, i) => {
        const line = document.createElement('div')
        line.className = 'line'
        const name = document.createElement('span')
        name.textContent = p.name + (p.id === r.you ? ' (вы)' : '')
        line.append(mode.avatar(i), name, p.bot ? 'Бот' : i === 0 ? 'Создатель' : 'Игрок')
        if (p.bot && r.owner) line.append(button('×', () => send('remove', { player: p.id })))
        return line
      }),
    )
    $('lock').hidden = $('bot').hidden = start.hidden = !r.owner
    $('waiting').hidden = r.owner
    $('lock').textContent = r.locked ? '🔒 Снять пароль' : '🔓 Задать пароль'
  }
  function ask(op, r) {
    pending = { op, id: r?.id }
    const pin = op === 'lock' || !!r?.locked
    $('nickname').hidden = $('nickname').disabled = op === 'lock'
    $('nickname').value = localStorage.getItem('nickname') || ''
    $('code').hidden = $('pin').disabled = !pin
    $('pin').required = pin
    $('pin').value = ''
    $('issue').textContent = ''
    $('heading').textContent = op === 'lock' ? 'Пароль лобби' : r ? 'Лобби · ' + r.host : 'Новое лобби'
    $('confirm').textContent = op === 'lock' ? 'Установить' : r ? 'Войти' : 'Создать'
    $('prompt').showModal()
    $(op === 'lock' ? 'pin' : 'nickname').focus()
  }
  $('credentials').onsubmit = async (e) => {
    e.preventDefault()
    $('confirm').disabled = true
    const { op, id } = pending
    const name = $('nickname').value.trim()
    if (await send(op, { ...(id ? { id } : {}), name, pin: $('pin').value })) {
      if (op !== 'lock') localStorage.setItem('nickname', name)
      $('prompt').close()
    }
    $('confirm').disabled = false
  }
  $('pin').oninput = () => ($('pin').value = $('pin').value.replace(/\D/g, '').slice(0, 4))
  if (matchMedia('(pointer:coarse)').matches) {
    $('pad').hidden = false
    $('pin').inputMode = 'none'
    for (const k of '123456789C0⌫')
      $('pad').append(
        button(k, () => {
          const p = $('pin')
          p.value = k === 'C' ? '' : k === '⌫' ? p.value.slice(0, -1) : (p.value + k).slice(0, 4)
        }),
      )
  }
  $('cancel').onclick = () => $('prompt').close()
  $('make').onclick = () => ask('create')
  $('enter').onclick = () => {
    lastList = null
    $('rooms').textContent = 'Загрузка…'
    screen('browse')
    send('list')
  }
  $('home').onclick = () => screen('gate')
  $('lock').onclick = () => (room.locked ? send('lock', { pin: '' }) : ask('lock'))
  $('exit').onclick = () => send('leave')
  $('plus').onclick = async () => {
    if (await send('add', { name: $('botname').value.trim() })) $('botname').value = ''
  }
  $('botname').onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      $('plus').click()
    }
  }
  for (const m of modes) {
    $(m.id).querySelector('strong').prepend(icon(m.id))
    $(m.id).onclick = () => send('mode', { mode: m.id })
  }
  $('setup').onsubmit = (e) => {
    e.preventDefault()
    if (room.owner) send('start')
  }
  function quit() {
    send(room.owner ? 'back' : 'leave')
  }
  $('stop').onclick = $('back').onclick = quit
  $('result').oncancel = (e) => {
    e.preventDefault()
    quit()
  }
  screen('gate')
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !$('browse').hidden) send('list')
  })
  async function poll() {
    if (auth) await send('poll')
    else if (!$('browse').hidden) await send('list')
    setTimeout(poll, game ? (room.game.manual.filter(Boolean).length > 1 ? 300 : 3500) : 1300)
  }
  poll()
}
