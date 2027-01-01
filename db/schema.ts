import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'
export const rooms = sqliteTable(
  'rooms',
  {
    id: text('id').primaryKey(),
    rev: integer('rev').notNull(),
    updated: integer('updated').notNull(),
    status: text('status').notNull(),
    data: text('data').notNull(),
  },
  (t) => [index('active_rooms').on(t.status, t.updated)],
)
