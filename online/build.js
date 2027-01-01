import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
export function buildWorker(ids, enabled) {
  const pages = {}
  for (const folder of ['', ...ids.map((id) => id + '/')]) {
    pages['/' + folder] = readFileSync('dist/client/' + folder + 'index.html', 'utf8')
  }
  const server = readFileSync('online/server.js', 'utf8')
  const placeholder = 'const runtime = { enabled: false, pages: {} }'
  if (!server.includes(placeholder)) throw Error('Missing Worker settings placeholder')
  mkdirSync('dist/server', { recursive: true })
  writeFileSync('dist/client/game.config.js', 'export const multiplayer = ' + enabled + '\n')
  writeFileSync(
    'dist/server/index.js',
    server.replace(placeholder, () => 'const runtime = ' + JSON.stringify({ enabled, pages })),
  )
}
