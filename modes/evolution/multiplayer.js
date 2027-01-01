import { ballot } from './vote.js'
export const attach = ballot({
  title: 'Усиление',
  options: ['Коготь', 'Пластина', 'Пластырь'],
  deadline: (turn) => [12, 28, 44][turn],
})
