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

function filters({ status, sort, archived = 'false' }) {
  validate(['true', 'false', 'all'].includes(archived), 'Invalid archive filter.')
  validate(status === undefined || statuses.includes(status), 'Unknown status.')
  validate(sort === undefined || ['priorityScore', 'dueDate'].includes(sort), 'Unknown sort field.')
  return { status, sort, archived }
}

function orderNumber(id) {
  const number = Number(id.replace(/^PO-/, ''))
  validate(/^(PO-)?\d+$/.test(id) && Number.isSafeInteger(number), 'Invalid order ID.')
  return number
}

// Build a partial update only from these explicit column names.
function change(body, today, existing) {
  validate(body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length,
    'Provide order fields to update.')
  if (Object.hasOwn(body, 'archived')) {
    validate(typeof body.archived === 'boolean' && Object.keys(body).length === 1,
      'Send archived as a boolean on its own.')
    return { archived: Number(body.archived) }
  }
  validate(Object.keys(body).every(key => ['productName', 'quantity', 'dueDate', 'status'].includes(key)),
    'Unknown or read-only order field.')
  if (existing.archived) {
    throw Object.assign(new Error('Archived order'), { status: 409, details: 'Restore this order before editing it.' })
  }
  const fields = {}
  if (Object.hasOwn(body, 'status')) {
    validate(statuses.includes(body.status), 'Unknown status.')
    fields.status = body.status
  }
  if (['productName', 'quantity', 'dueDate'].some(key => Object.hasOwn(body, key))) {
    const merged = { ...existing, ...body }
    // An overdue order can be corrected without rescheduling it.
    const minimum = merged.dueDate === existing.dueDate ? existing.dueDate : today
    Object.assign(fields, creation(merged, minimum))
  }
  return fields
}

module.exports = { creation, filters, change, orderNumber }
