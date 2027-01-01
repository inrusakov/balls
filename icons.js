// Compact vector insignia. Stroke and inset colors remain legible at touch sizes.
const symbols = {
  raid: ['#ffcc6c', 'M3 21V10L2 8V3h4v4h4V3h4v4h4V3h4v5l-1 2v11H3Zm6 0v-5a3 3 0 0 1 6 0v5M3 11h18'],
  marbles: ['#d0a6ff', 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM8 10q1-3 4-3M3 14Q-2 23 14 15T20 9'],
  horses: ['#ffe5a0', 'M7 3C-1 14 4 22 12 22S25 14 17 3l-4 2c5 9 2 12-1 12S6 14 11 5ZM7 11h.2M17 11h.2'],
  arena: ['#ffba72', 'M3 3l5 1 12 16M3 3l1 5 16 12M14 20l6-6M21 3l-5 1-4 5m9-6-1 5-5 4M9 15l-5 5M4 14l6 6'],
  evolution: [
    '#73ffde',
    'M4 7Q6 1 13 5Q22 5 21 13Q21 22 12 20Q1 20 4 7ZM8 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M17 9h.1M16 16h.1',
  ],
}
export function modeIcon(name) {
  return drawIcon(symbols[name])
}
export function drawIcon([color, path]) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.color = color
  svg.innerHTML = '<path d="' + path + '"/>'
  return svg
}
