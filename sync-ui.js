// Bundle local copies so a single mode directory is a complete npm project.
import { modeIds } from './profiles.js'
import { readFileSync, writeFileSync } from 'node:fs'
for (const mode of modeIds) {
  for (const file of ['player.js', 'base.css', 'hud.css', ...(['horses', 'raid'].includes(mode) ? [] : ['vote.js'])]) {
    const path = `modes/${mode}/${file}`
    const source = readFileSync(file === 'vote.js' ? 'online/vote.js' : file)
    if (process.argv.includes('--check')) {
      if (!source.equals(readFileSync(path))) throw Error('Run npm run sync:ui to refresh ' + path)
    } else writeFileSync(path, source)
  }
}
