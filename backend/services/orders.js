function priority(quantity, dueDate, today) {
  const days = (Date.parse(dueDate) - Date.parse(today)) / 86400000
  const urgency = Math.max(0, 70 - 7 * Math.max(0, days))
  const priorityScore = urgency + Math.min(30, Math.ceil(quantity / 100))
  const priorityLabel = priorityScore >= 70 ? 'High' : priorityScore >= 40 ? 'Medium' : 'Low'
  return { priorityScore, priorityLabel }
}

function ordersService(db) {
  const all = db.prepare('SELECT * FROM orders ORDER BY id DESC')
  const filtered = db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC')
  const insert = db.prepare('INSERT INTO orders(productName, quantity, dueDate) VALUES (?, ?, ?) RETURNING *')
  const find = db.prepare('SELECT * FROM orders WHERE id = ?')
  const remove = db.prepare('DELETE FROM orders WHERE id = ?')
  const update = db.prepare(`
    UPDATE orders SET productName=@productName, quantity=@quantity, dueDate=@dueDate,
      status=@status, archived=@archived WHERE id=@id RETURNING *
  `)

  function present({ id, archived, ...order }, today) {
    return {
      orderId: 'PO-' + String(id).padStart(5, '0'),
      ...order,
      archived: !!archived,
      ...priority(order.quantity, order.dueDate, today)
    }
  }

  return {
    list({ status, sort, archived }, today) {
      const rows = status ? filtered.all(status) : all.all()
      const orders = rows.filter(row => archived === 'all' || !!row.archived === (archived === 'true'))
        .map(row => present(row, today))
      if (sort === 'priorityScore') orders.sort((a, b) => b.priorityScore - a.priorityScore)
      if (sort === 'dueDate') orders.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      return orders
    },
    create({ productName, quantity, dueDate }, today) {
      return present(insert.get(productName, quantity, dueDate), today)
    },
    update(id, changes, today) {
      const row = find.get(id)
      if (!row) return
      return present(update.get({ ...row, ...changes(row) }), today)
    },
    remove(id) {
      return remove.run(id).changes
    }
  }
}

module.exports = { ordersService, priority }
