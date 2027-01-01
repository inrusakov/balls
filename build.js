import { build } from 'vite'
import { rmSync } from 'node:fs'
import { modeIds, isOnline } from './profiles.js'

const profile = process.argv[2] ?? 'production'
if (!['production', 'offline', 'online'].includes(profile)) throw Error('Unknown build profile')
rmSync('dist/server', { recursive: true, force: true })
await build({ mode: profile, base: './', build: { outDir: 'dist/client', emptyOutDir: true } })
for (const id of modeIds) {
  await build({
    root: 'modes/' + id,
    configFile: false,
    base: './',
    build: { outDir: '../../dist/client/' + id, emptyOutDir: true },
  })
}
const { buildWorker } = await import('./online/build.js')
buildWorker(modeIds, isOnline(profile))
