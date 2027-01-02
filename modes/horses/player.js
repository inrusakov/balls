export function mount(modes) {
  const $ = (id) => document.getElementById(id)
  let lastRanking = '',
    driver
  let mode = modes[0]
  function render() {
    if (playing) mode.render(race)
  }
  function choose(next) {
    mode = next
    for (const item of modes) {
      document.body.classList.toggle(item.id, item === mode)
      $(item.id)?.setAttribute('aria-pressed', String(item === mode))
    }
    $('error').hidden = true
    $('startText').textContent = mode.startLabel
    $('stop').textContent = mode.stopLabel ?? 'Завершить заезд'
    $('repeat').textContent = mode.againLabel ?? 'Ещё заезд'
    $('result').querySelector('h2').textContent = mode.resultLabel ?? 'Порядок финиша'
    setup(names())
  }
  for (const item of modes) {
    const button = $(item.id)
    if (button) button.onclick = () => choose(item)
  }
  const backdrop = modes.find((item) => item.background)
  backdrop?.background()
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
    $('sound').setAttribute('aria-pressed', String(!muted))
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
      document.fullscreenElement
        ? 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6'
        : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
      document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'На весь экран',
    )
  document.onfullscreenchange()
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  function line(id) {
    const row = document.createElement('div')
    row.className = 'line'
    row.append(mode.avatar(id))
    return row
  }
  const names = () => [...$('entries').querySelectorAll('input')].map((input) => input.value.trim())
  function setup(list, focus) {
    lastRanking = ''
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
      row.append(input)
      if (mode.detail) {
        const detail = document.createElement('i')
        detail.className = 'weapon'
        detail.textContent = mode.detail(id)
        row.append(detail)
      }
      row.append(remove)
      $('entries').append(row)
      if (id === focus) input.focus()
    })
    $('count').textContent = list.length
  }
  $('add').onclick = () => setup([...names(), ''], names().length)
  const supplied = new URLSearchParams(location.hash.slice(1))
    .getAll('name')
    .map((value) => value.trim().slice(0, 22))
    .filter(Boolean)
  setup(supplied.length >= 2 ? supplied : ['Алексей', 'Даша', 'Максим', 'Соня'])
  choose(mode)
  // Keep the same logical playing field on a 1080p monitor and a 4K TV.
  function scaleScreen() {
    const scale = Math.max(1, Math.min(innerWidth / 1920, innerHeight / 1080))
    document.body.style.setProperty('--screen-scale', scale)
  }
  scaleScreen()
  window.addEventListener('resize', () => {
    scaleScreen()
    if (playing) mode.resize?.()
    else backdrop?.background()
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
    try {
      lastRanking = ''
      mode.prepare()
    } catch (error) {
      console.error(error)
      $('error').hidden = false
      return
    }
    $('result').close()
    window.scrollTo(0, 0)
    $('section').textContent = ''
    playing = true
    document.body.classList.add('running')
    document.querySelector('main').hidden = true
    $('live').hidden = false
    race = driver ? driver.create(mode, names()) : mode.create(names())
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
    if (id === 'ranking') {
      const key = balls.map((b) => [b.id, b.time, mode.status?.(race, b)].join(':')).join('|')
      if (key === lastRanking) return
      lastRanking = key
    }
    $(id).replaceChildren(
      ...balls.map((b, i) => {
        const row = line(b.id)
        row.prepend(String(i + 1))
        const name = document.createElement('span')
        name.textContent = b.name
        row.append(name, b.time ? b.time.toFixed(2) + ' с' : (mode.status?.(race, b) ?? ''))
        return row
      }),
    )
  }
  function tick(now) {
    const dt = Math.max(0, (now - previous) / 1000)
    previous = now
    const frameState = driver?.frame(mode, race)
    const target = frameState?.time
    if (driver) remaining = Math.max(0, -target)
    if (remaining > 0 || (driver && lastTick !== 0)) {
      if (!driver) remaining -= dt
      const n = Math.max(0, Math.ceil(remaining))
      if (n !== lastTick) beep(n ? 440 : 880)
      lastTick = n
      $('countdown').textContent = n || ''
      buffer = Math.min(0.05, Math.max(0, -remaining))
    } else buffer += Math.min(dt, 0.05) // Avoid skipping entire sections after a suspended frame.
    if (driver) {
      race = frameState.race
      buffer = target - race.time
    }
    const { step } = mode
    while (buffer >= step && race.finish.length < race.balls.length) {
      driver?.before(race)
      mode.advance(race, step)
      buffer -= step
    }
    driver?.ui(race)
    if (places !== race.finish.length) beep(720)
    if (
      places !== race.finish.length ||
      dt === 0 ||
      Math.floor(race.time * 6) !== Math.floor((race.time - dt) * 6)
    ) {
      places = race.finish.length
      if (mode.region) $('section').textContent = mode.region(race)
      $('timer').textContent = clock(race.time)
      ranking(
        'ranking',
        mode.standings?.(race) ?? [
          ...race.finish,
          ...race.balls.filter((b) => !b.time).sort((a, b) => b.s - a.s),
        ],
      )
    }
    render()
    if (places === race.balls.length && (!driver || driver.confirmed(race))) {
      $('live').hidden = true
      ranking('order', race.finish)
      $('result').showModal()
    } else frame = requestAnimationFrame(tick)
  }
  function back() {
    cancelAnimationFrame(frame)
    playing = false
    mode.stop()
    $('result').close()
    $('live').hidden = true
    $('countdown').textContent = ''
    document.body.classList.remove('running')
    document.querySelector('main').hidden = false
    setup(names())
  }
  $('stop').onclick = $('back').onclick = $('result').oncancel = back
  $('repeat').onclick = start
  return {
    choose,
    begin(session, list) {
      driver = session
      setup(list)
      start()
    },
    reset() {
      if (playing) back()
      driver = null
    },
  }
}
