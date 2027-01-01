import { cpSync, mkdirSync, existsSync } from 'node:fs'
import { resolve, basename } from 'node:path'
import { build } from 'vite'
import { modeIds, onlineModeIds } from './profiles.js'

const id = process.argv[2]
if (!modeIds.includes(id)) throw Error('Use npm run export:mode -- ' + modeIds.join('|'))
const root = resolve('modes', id)
const out = resolve('exports', id)
mkdirSync(out, { recursive: true })
const source = resolve(out, 'source')
if (existsSync(source)) throw Error('Move the existing export before replacing ' + source)
cpSync(root, source, {
  recursive: true,
  filter: (path) => !['node_modules', 'dist', '.git'].includes(basename(path)),
})
const common = { root: source, configFile: false, base: './' }
await build({ ...common, build: { outDir: resolve(out, 'web'), emptyOutDir: true } })
await build({
  ...common,
  build: {
    outDir: resolve(out, 'engine'),
    emptyOutDir: true,
    lib: { entry: resolve(source, 'engine.js'), formats: ['es'], fileName: () => 'index.mjs' },
  },
})
if (onlineModeIds.includes(id))
  await build({
    ...common,
    build: {
      outDir: resolve(out, 'engine'),
      emptyOutDir: false,
      lib: { entry: resolve(source, 'multiplayer.js'), formats: ['es'], fileName: () => 'multiplayer.mjs' },
    },
  })
if (id === 'marbles' || id === 'arena')
  cpSync('node_modules/three/LICENSE', resolve(out, 'web/THREE-LICENSE.txt'))
if (id === 'marbles') cpSync('node_modules/three/LICENSE', resolve(out, 'engine/THREE-LICENSE.txt'))
for (const font of ['manrope', 'unbounded'])
  cpSync(
    'node_modules/@fontsource-variable/' + font + '/LICENSE',
    resolve(out, 'web/' + font + '-LICENSE.txt'),
  )
console.log(out)
