const db = require('./index')()
const rows = [
  ['Hydraulic Pump Assembly', 2400, 1, 'In Progress'],
  ['Precision Gear Shaft', 1500, 2, 'Pending'],
  ['Motor Housing', 3200, 3, 'In Progress'],
  ['Stainless Steel Flange', 850, 4, 'Pending'],
  ['Bearing Retainer', 1200, 5, 'In Progress'],
  ['Aluminum Heat Sink', 600, 7, 'Pending'],
  ['Valve Body', 350, 9, 'Pending'],
  ['Drive Coupling', 500, -1, 'Completed'],
  ['Piston Ring Set', 1800, 0, 'Completed'],
  ['Rotor Hub', 400, -2, 'Completed']
]
const insert = db.prepare('INSERT INTO orders(productName, quantity, dueDate, status) VALUES (?, ?, ?, ?)')
db.transaction(() => {
  if (db.prepare('SELECT 1 FROM orders LIMIT 1').get()) return
  for (const [product, quantity, days, status] of rows.reverse()) {
    const due = new Date(Date.now() + days * 86400000)
    insert.run(product, quantity, due.toISOString().slice(0, 10), status)
  }
})()
db.close()
