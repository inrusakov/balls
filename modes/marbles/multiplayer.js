import { ballot } from './vote.js'
import { phases } from './phases.js'
export const attach = ballot({
  title: 'Фаза',
  options: phases.map((p) => p.name),
  deadline: (turn) => 4 + turn * 15,
})
