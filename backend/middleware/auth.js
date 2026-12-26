const { createHash, randomBytes, timingSafeEqual } = require('node:crypto')
const { rateLimit } = require('express-rate-limit')

const lifetime = 8 * 60 * 60 * 1000
const digest = value => createHash('sha256').update(value).digest()

module.exports = function createAuth(password) {
  if (typeof password !== 'string' || password.trim().length < 16) {
    throw new Error('Set DASHBOARD_PASSWORD to at least 16 characters. See README.md.')
  }
  const expected = digest(password)
  const sessions = new Map()
  const cookie = {
    path: '/api',
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production'
  }
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    message: { error: 'Too many attempts', details: 'Please retry in 15 minutes.' }
  })

  function login(req, res) {
    const { username, password } = req.body ?? {}
    if (typeof password !== 'string' || !timingSafeEqual(digest(password), expected) || username !== 'operator') {
      return res.status(401).json({ error: 'Unauthorized', details: 'Incorrect username or password.' })
    }
    const now = Date.now()
    for (const [id, expires] of sessions) {
      if (expires <= now) sessions.delete(id)
    }
    sessions.delete(req.cookies.session)
    const id = randomBytes(32).toString('hex')
    sessions.set(id, now + lifetime)
    res.cookie('session', id, { ...cookie, maxAge: lifetime })
    res.status(204).end()
  }

  function requireSession(req, res, next) {
    const id = req.cookies.session
    if (sessions.get(id) > Date.now()) return next()
    sessions.delete(id)
    res.status(401).json({ error: 'Unauthorized', details: 'Sign in to access production orders.' })
  }

  function logout(req, res) {
    sessions.delete(req.cookies.session)
    res.clearCookie('session', cookie)
    res.status(204).end()
  }
  return { limit, login, requireSession, logout }
}
