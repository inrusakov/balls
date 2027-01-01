// Compact vector insignia. Stroke and inset colors remain legible at touch sizes.
const symbols = {
  marbles: ['#d0a6ff', 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM8 10q1-3 4-3M3 14Q-2 23 14 15T20 9'],
  horses: ['#ffe5a0', 'M7 3C-1 14 4 22 12 22S25 14 17 3l-4 2c5 9 2 12-1 12S6 14 11 5ZM7 11h.2M17 11h.2'],
  arena: ['#ffba72', 'M3 3l5 1 12 16M3 3l1 5 16 12M14 20l6-6M21 3l-5 1-4 5m9-6-1 5-5 4M9 15l-5 5M4 14l6 6'],
  evolution: [
    '#73ffde',
    'M4 7Q6 1 13 5Q22 5 21 13Q21 22 12 20Q1 20 4 7ZM8 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M17 9h.1M16 16h.1',
  ],

  Злость: ['#ff7965', 'M10 5 21 3l-2 11M5 10 12 3M5 14l3-2 5 2 1 4-4 3H6l-3-4Z M16 8l-3 3'],
  Доброта: ['#70ffcf', 'M12 20 4 12C-1 5 7 1 12 7c5-6 13-2 8 5Z M5 12h4l2-3 2 6 2-3h4'],
  Удивление: ['#ffdb68', 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z M4 3v4M2 5h4M18 19h4M20 17v4'],
  Пьянь: ['#c1ff58', 'M9 3h6M10 3v6L4 18q-1 3 2 3h12q3 0 2-3l-6-9V3M7 14q3-2 5 0t5 0M11 17h.1'],
  Оглушение: ['#ffda57', 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z M3 4l2 1M19 5l2-1'],
  Мороз: ['#99ecff', 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4 4v5M20 14l-4-4V5'],
  Путы: ['#dfadff', 'M10 7l3-3a5 5 0 0 1 7 7l-4 4M14 17l-3 3a5 5 0 0 1-7-7l4-4M8 16l8-8'],
  Заряд: ['#ffeabd', 'M5 3h14M5 21h14M7 3c0 8 4 6 4 9s-4 1-4 9M17 3c0 8-4 6-4 9s4 1 4 9M9 7h6M10 18h4'],
  Стрелы: ['#ffbc74', 'M4 20 20 4m-7 1 8-2-2 8-2-4Z M4 15v5h5M8 12v4h4M3 10l7-7M14 21l7-7'],
  Молния: ['#94eeff', 'M14 2 4 14h7l-1 8L21 9h-8Z'],
  Землетрясение: ['#ff8760', 'M2 10h6l3-5-1 9 5-4-3 11 6-11h4M2 14l4-1 1 6M18 16l4-2'],
  Коготь: ['#ff927b', 'M3 19Q3 8 13 3 7 10 3 19ZM9 20Q9 9 18 5 13 11 9 20ZM15 21Q15 12 22 9Z'],
  Пластина: ['#79ebff', 'M12 2 3 6v5q1 7 9 11 8-4 9-11V6Z M12 6v11M7 9l5-3 5 3'],
  Пластырь: ['#84ffb3', 'M4 13 13 4a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7Z M9 12h6M12 9v6M6 17h.1M18 7h.1'],
}
export function icon(name) {
  const [color, path] = symbols[name]
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.color = color
  svg.innerHTML = '<path d="' + path + '"/>'
  return svg
}
