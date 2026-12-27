const Database = require('better-sqlite3')
const fs = require('node:fs')
const path = require('node:path')

module.exports = function openDatabase(filename = path.join(__dirname, 'orders.sqlite')) {
  const db = new Database(filename)
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
  db.transaction(() => {
    const columns = db.pragma('table_info(orders)')
    if (columns.length && !columns.some(column => column.name === 'archived')) {
      // Rebuild once to retain issued IDs and enable AUTOINCREMENT after deletes.
      db.exec('DROP INDEX IF EXISTS orders_status_due; ALTER TABLE orders RENAME TO previous_orders;')
      db.exec(schema)
      db.exec(`
        INSERT INTO orders(id, productName, quantity, dueDate, status)
        SELECT id, productName, quantity, dueDate, status FROM previous_orders;
        DROP TABLE previous_orders;
      `)
    } else {
      db.exec(schema)
    }
  }).immediate()
  return db
}
