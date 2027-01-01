import { isOnline, modeIds } from './profiles.js'
import { buildWorker } from './online/build.js'

const profile = process.argv[2] ?? 'production'
if (!['production', 'offline', 'online'].includes(profile)) throw Error('Unknown profile')
buildWorker(modeIds, isOnline(profile))
