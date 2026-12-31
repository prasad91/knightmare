import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'

// Local implementation of the two D1 methods used by the game.
export function localDB() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./drizzle/0000_rooms.sql', import.meta.url), 'utf8'))
  return {
    prepare(sql) {
      const statement = db.prepare(sql)
      return {
        bind(...args) {
          return {
            first: () => statement.get(...args),
            run: () => ({ meta: statement.run(...args) })
          }
        }
      }
    }
  }
}
