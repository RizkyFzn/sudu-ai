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
      const date = today()
      const order = service.update(validate.orderNumber(req.params.id), row => validate.change(req.body, date, row), date)
      if (!order) return res.status(404).json({ error: 'Order not found', details: 'Refresh the order list.' })
      res.json(order)
    },
    remove(req, res) {
      if (!service.remove(validate.orderNumber(req.params.id))) {
        return res.status(404).json({ error: 'Order not found', details: 'Refresh the order list.' })
      }
      res.status(204).end()
    }
  }
}
