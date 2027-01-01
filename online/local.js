import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
const db = new DatabaseSync(':memory:')
for (const f of readdirSync('drizzle').filter((f) => f.endsWith('.sql')))
  db.exec(readFileSync('drizzle/' + f, 'utf8'))
export const DB = {
  prepare(sql) {
    const stmt = db.prepare(sql)
    return {
      bind(...params) {
        return {
          async first() {
            return stmt.get(...params)
          },
          async run() {
            return { meta: stmt.run(...params) }
          },
          async all() {
            return { results: stmt.all(...params) }
          },
        }
      },
    }
  },
}
