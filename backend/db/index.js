const Database = require('better-sqlite3')
const fs = require('node:fs')
const path = require('node:path')

module.exports = function openDatabase(filename = path.join(__dirname, 'orders.sqlite')) {
  const db = new Database(filename)
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'))
  return db
}
