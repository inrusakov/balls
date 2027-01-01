import { maps } from './maps.js'
import { advance, colorFor, createRace, step } from './race.js'
import { createGallop, runGallop } from './gallop.js'
import { meadow, avatar, region } from './meadow.js'
import { sky } from './sky.js'
import { view } from './view.js'

const $ = (id) => document.getElementById(id)
const map = maps[0]
let draw,
  horses = false
function render() {
  if (!playing) return
  if (horses) meadow($('meadow'), race)
  else draw(race, true)
}
function choose(next) {
  horses = next
  document.body.classList.toggle('horses', horses)
  $('horses').setAttribute('aria-pressed', String(horses))
  $('marbles').setAttribute('aria-pressed', String(!horses))
  $('error').hidden = true
  $('startText').textContent = horses ? 'Начать скачки' : 'Начать заезд'
  setup(names())
}
$('horses').onclick = () => choose(true)
$('marbles').onclick = () => choose(false)
sky($('sky'), innerWidth, innerHeight)
let race,
  playing = false,
  previous,
  remaining,
  buffer,
  frame,
  places,
  lastTick
let audio,
  muted = true
function icon(id, path, label) {
  $(id).innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>'
  $(id).setAttribute('aria-label', label)
}
function soundIcon() {
  icon(
    'sound',
    'M3 9h4l5-4v14l-5-4H3z ' + (muted ? 'M16 10l5 5m0-5-5 5' : 'M16 8q4 4 0 8m3-11q7 7 0 14'),
    muted ? 'Включить звук' : 'Выключить звук',
  )
}
function beep(hz) {
  if (muted) return
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.frequency.value = hz
  gain.gain.value = 0.1
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime + 0.24)
}
soundIcon()
$('sound').onclick = () => {
  audio ??= new AudioContext()
  audio.resume()
  muted = !muted
  soundIcon()
  beep(600)
}
if (!document.fullscreenEnabled) $('full').hidden = true
document.onfullscreenchange = () =>
  icon(
    'full',
    document.fullscreenElement ? 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6' : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
    document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'На весь экран',
  )
document.onfullscreenchange()
$('full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
function line(id) {
  const row = document.createElement('div')
  row.className = 'line'
  if (horses) {
    row.append(avatar(id))
    return row
  }
  const dot = document.createElement('div')
  dot.className = 'ball'
  dot.style.setProperty('--c', colorFor(id))
  row.append(dot)
  return row
}
const names = () => [...$('entries').querySelectorAll('input')].map((input) => input.value.trim())
function setup(list, focus) {
  $('entries').replaceChildren()
  list.forEach((name, id) => {
    const row = line(id)
    const input = document.createElement('input')
    input.maxLength = 22
    input.required = true
    input.value = name
    input.placeholder = 'Имя участника'
    input.setAttribute('aria-label', 'Участник ' + (id + 1))
    input.oninput = () => {
      $('entries')
        .querySelectorAll('input')
        .forEach((el) => el.setCustomValidity(''))
    }
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.textContent = '×'
    remove.className = 'close'
    remove.setAttribute('aria-label', 'Удалить участника ' + (id + 1))
    remove.hidden = list.length <= 2
    remove.onclick = () => setup(names().filter((_, i) => i !== id))
    row.append(input, remove)
    $('entries').append(row)
    if (id === focus) input.focus()
  })
  $('count').textContent = list.length
}
$('add').onclick = () => setup([...names(), ''], names().length)
setup(['Алексей', 'Даша', 'Максим', 'Соня'])
window.addEventListener('resize', () => {
  if (playing && !horses) draw.resize()
  else if (!playing) sky($('sky'), innerWidth, innerHeight)
  render()
})
$('setup').onsubmit = (e) => {
  e.preventDefault()
  const seen = new Set()
  for (const input of $('entries').querySelectorAll('input')) {
    const name = input.value.trim().toLowerCase()
    input.setCustomValidity(!name ? 'Введите имя' : seen.has(name) ? 'Это имя уже занято' : '')
    if (!input.reportValidity()) return
    seen.add(name)
  }
  start()
}
function start() {
  if (!horses) {
    try {
      draw ??= view($('world'), map)
      draw.resize()
    } catch {
      $('error').hidden = false
      return
    }
  }
  $('result').close()
  window.scrollTo(0, 0)
  $('meadow').hidden = !horses
  $('mood').hidden = true
  $('section').textContent = ''
  playing = true
  document.body.classList.add('running')
  document.querySelector('main').hidden = true
  $('live').hidden = false
  race = horses ? createGallop(names()) : createRace(names(), map)
  previous = performance.now()
  buffer = places = 0
  remaining = 3
  lastTick = -1
  tick(previous)
}
function clock(time) {
  return [Math.floor(time / 60), Math.floor(time % 60)].map((n) => String(n).padStart(2, '0')).join(':')
}
function ranking(id, balls) {
  $(id).replaceChildren(
    ...balls.map((b, i) => {
      const row = line(b.id)
      row.prepend(String(i + 1))
      const name = document.createElement('span')
      name.textContent = b.name
      row.append(
        name,
        b.time
          ? b.time.toFixed(2) + ' с'
          : horses
            ? race.time < b.boostUntil
              ? '×2'
              : (b.effect?.name ?? '')
            : '',
      )
      return row
    }),
  )
}
function tick(now) {
  const dt = Math.max(0, (now - previous) / 1000)
  previous = now
  if (remaining > 0) {
    remaining -= dt
    const n = Math.max(0, Math.ceil(remaining))
    if (n !== lastTick) beep(n ? 440 : 880)
    lastTick = n
    $('countdown').textContent = n || ''
    buffer = Math.min(0.05, Math.max(0, -remaining))
  } else buffer += Math.min(dt, 0.05) // Avoid skipping entire sections after a suspended frame.
  while (buffer >= step && race.finish.length < race.balls.length) {
    if (horses) runGallop(race, step)
    else advance(race)
    buffer -= step
  }
  if (places !== race.finish.length) beep(720)
  if (
    places !== race.finish.length ||
    dt === 0 ||
    Math.floor(race.time * 6) !== Math.floor((race.time - dt) * 6)
  ) {
    places = race.finish.length
    if (horses) $('section').textContent = region(race)
    $('timer').textContent = clock(race.time)
    ranking('ranking', [...race.finish, ...race.balls.filter((b) => !b.time).sort((a, b) => b.s - a.s)])
  }
  render()
  if (places === race.balls.length) {
    $('live').hidden = true
    ranking('order', race.finish)
    $('result').showModal()
  } else frame = requestAnimationFrame(tick)
}
function back() {
  cancelAnimationFrame(frame)
  playing = false
  $('meadow').hidden = true
  document.body.classList.remove('has-mood', 'drunk')
  $('result').close()
  $('live').hidden = true
  $('countdown').textContent = ''
  document.body.classList.remove('running')
  document.querySelector('main').hidden = false
  setup(names())
}
$('stop').onclick = $('back').onclick = $('result').oncancel = back
$('repeat').onclick = start
