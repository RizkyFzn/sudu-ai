const { randomBytes, scrypt, scryptSync, timingSafeEqual } = require('node:crypto')
const { rateLimit } = require('express-rate-limit')

const lifetime = 8 * 60 * 60 * 1000
const derive = require('node:util').promisify(scrypt)
const cost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }

function getCredential(db, initialPassword) {
  const saved = db.prepare('SELECT salt, hash FROM operator_password WHERE id = 1').get()
  if (saved) return saved
  if (typeof initialPassword !== 'string' || initialPassword.trim().length < 16) {
    throw new Error('Set DASHBOARD_PASSWORD to at least 16 characters. See README.md.')
  }
  const salt = randomBytes(16)
  return { salt, hash: scryptSync(initialPassword, salt, 32, cost) }
}

module.exports = function createAuth(db, initialPassword) {
  let credential = getCredential(db, initialPassword)
  const sessions = new Map()

  async function matches(password, snapshot) {
    if (typeof password !== 'string') return false
    const hash = await derive(password, snapshot.salt, 32, cost)
    return timingSafeEqual(hash, snapshot.hash) && snapshot === credential
  }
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

  async function login(req, res) {
    const { username, password } = req.body ?? {}
    if (!(await matches(password, credential)) || username !== 'operator') {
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

  async function changePassword(req, res) {
    const { currentPassword, newPassword } = req.body ?? {}
    const snapshot = credential
    if (!(await matches(currentPassword, snapshot))) {
      return res.status(403).json({ error: 'Forbidden', details: 'Current password is incorrect.' })
    }
    if (typeof newPassword !== 'string' || newPassword.trim().length < 16 || newPassword.length > 128) {
      return res.status(400).json({ error: 'Invalid password', details: 'Use 16–128 characters, excluding outer spaces from the minimum.' })
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ error: 'Invalid password', details: 'Choose a different password.' })
    }
    const salt = randomBytes(16)
    const hash = await derive(newPassword, salt, 32, cost)
    // A concurrent change or sign-out may have invalidated the request during hashing.
    if (snapshot !== credential || !(sessions.get(req.cookies.session) > Date.now())) {
      return res.status(401).json({ error: 'Unauthorized', details: 'Please sign in again.' })
    }
    db.prepare('INSERT OR REPLACE INTO operator_password (id, salt, hash) VALUES (1, ?, ?)').run(salt, hash)
    credential = { salt, hash }
    sessions.clear()
    logout(req, res)
  }

  function logout(req, res) {
    sessions.delete(req.cookies.session)
    res.clearCookie('session', cookie)
    res.status(204).end()
  }
  return { limit, login, requireSession, changePassword, logout }
}
