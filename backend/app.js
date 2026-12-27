const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const createAuth = require('./middleware/auth')
const orders = require('./routes/orders')
const errors = require('./middleware/errors')

module.exports = function createApp(db, password = process.env.DASHBOARD_PASSWORD) {
  const app = express()
  const auth = createAuth(db, password)
  app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173', credentials: true }))
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  function requireJson(req, res, next) {
    if (!['GET', 'HEAD', 'DELETE'].includes(req.method) && !req.is('application/json')) {
      return res.status(415).json({ error: 'Unsupported media type', details: 'Send application/json.' })
    }
    next()
  }
  app.use(cookieParser())
  app.post('/api/login', auth.limit, requireJson, express.json({ limit: '2kb' }), auth.login)
  app.use('/api', auth.requireSession, requireJson)
  app.post('/api/logout', auth.logout)
  app.post('/api/change-password', auth.limit, express.json({ limit: '16kb' }), auth.changePassword)
  app.use('/api/orders', express.json({ limit: '16kb' }), orders(db))
  app.use((req, res) => res.status(404).json({ error: 'Not found', details: 'Unknown route.' }))
  app.use(errors)
  return app
}
