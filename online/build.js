import { mkdirSync, renameSync, readFileSync, writeFileSync } from 'node:fs'
// Vite emits five independent pages. Preserve their relative asset paths.
renameSync('dist', 'web-build')
mkdirSync('dist/server', { recursive: true })
renameSync('web-build', 'dist/client')
const pages = {}
for (const folder of ['', 'horses/', 'marbles/', 'evolution/', 'arena/']) {
  pages['/' + folder] = readFileSync('dist/client/' + folder + 'index.html', 'utf8')
}
writeFileSync(
  'dist/server/index.js',
  readFileSync('online/server.js', 'utf8').replace(
    'const pages = {}',
    () => 'const pages = ' + JSON.stringify(pages),
  ),
)
