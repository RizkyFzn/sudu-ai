const { Router } = require('express')
const controller = require('../controllers/orders')
const { ordersService } = require('../services/orders')

module.exports = function ordersRouter(db) {
  const orders = controller(ordersService(db))
  const router = Router()
  router.get('/', orders.list)
  router.post('/', orders.create)
  router.patch('/:id', orders.update)
  router.delete('/:id', orders.remove)
  return router
}
