import { ballot } from './vote.js'
import { commands } from './combat.js'
export const attach = ballot({
  title: 'Приказ',
  options: ['Стрелы', 'Молния', 'Землетрясение'],
  deadline: (turn) => commands[turn],
})
