const validate = require('../validators/orders')
const today = () => new Date().toISOString().slice(0, 10)

module.exports = function ordersController(service) {
  return {
    list(req, res) {
      res.json(service.list(validate.filters(req.query), today()))
    },
    create(req, res) {
      const date = today()
      res.status(201).json(service.create(validate.creation(req.body, date), date))
    },
    update(req, res) {
      const [id, status] = validate.change(req.params.id, req.body)
      const order = service.update(id, status, today())
      if (!order) return res.status(404).json({ error: 'Order not found', details: 'Refresh the order list.' })
      res.json(order)
    }
  }
}
