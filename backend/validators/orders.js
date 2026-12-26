const statuses = ['Pending', 'In Progress', 'Completed']

function validate(condition, details) {
  if (!condition) throw Object.assign(new Error('Invalid request'), { status: 400, details })
}

function creation(body, today) {
  const { productName, quantity, dueDate } = body ?? {}
  validate(typeof productName === 'string' && productName.trim() && productName.trim().length <= 120,
    'Enter a product name of 1–120 characters.')
  validate(Number.isSafeInteger(quantity) && quantity > 0, 'Quantity must be a positive integer.')
  validate(typeof dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dueDate) &&
    Number.isFinite(Date.parse(dueDate)) && new Date(dueDate).toISOString().startsWith(dueDate) &&
    dueDate >= today, 'Use a valid YYYY-MM-DD date today or later (UTC).')
  return { productName: productName.trim(), quantity, dueDate }
}

function filters({ status, sort }) {
  validate(status === undefined || statuses.includes(status), 'Unknown status.')
  validate(sort === undefined || ['priorityScore', 'dueDate'].includes(sort), 'Unknown sort field.')
  return { status, sort }
}

function change(id, body) {
  validate(statuses.includes(body?.status), 'Unknown status.')
  const number = Number(id.replace(/^PO-/, ''))
  validate(/^(PO-)?\d+$/.test(id) && Number.isSafeInteger(number), 'Invalid order ID.')
  return [number, body.status]
}

module.exports = { creation, filters, change }
