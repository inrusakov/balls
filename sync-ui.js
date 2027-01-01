// Bundle local copies so a single mode directory is a complete npm project.
import { readFileSync, writeFileSync } from 'node:fs'
for (const mode of ['marbles', 'horses', 'arena', 'evolution']) {
  for (const file of ['player.js', 'base.css']) {
    const path = `modes/${mode}/${file}`
    const source = readFileSync(file)
    if (process.argv.includes('--check')) {
      if (!source.equals(readFileSync(path))) throw Error('Run npm run sync:ui to refresh ' + path)
    } else writeFileSync(path, source)
  }
}
