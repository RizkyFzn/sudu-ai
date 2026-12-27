const request = require('supertest')
const openDatabase = require('./db')
const createApp = require('./app')

const initial = 'initial-test-password'
const replacement = 'second-test-password'
const path = '/api/change-password'
const login = (api, password) => api.post('/api/login').send({ username: 'operator', password })

let db, app, agent
beforeEach(async () => {
  db = openDatabase(':memory:')
  app = createApp(db, initial)
  agent = request.agent(app)
  await login(agent, initial).expect(204)
})
afterEach(() => db.close())

test('requires an active session and the current password', async () => {
  const body = { currentPassword: initial, newPassword: replacement }
  await request(app).post(path).send(body).expect(401)
  await agent.post(path).send({ ...body, currentPassword: 'invalid' }).expect(403)
  await agent.get('/api/orders').expect(200)
  await login(request(app), initial).expect(204)
})

test.each(['short', initial, ' '.repeat(20), 'a'.repeat(129), 123])('rejects invalid replacement %j', async newPassword => {
  await agent.post(path).send({ currentPassword: initial, newPassword }).expect(400)
  expect(db.prepare('SELECT * FROM operator_password').get()).toBeUndefined()
})

test('revokes all sessions and persists the replacement across app restarts', async () => {
  const other = request.agent(app)
  await login(other, initial).expect(204)
  await agent.post(path).send({ currentPassword: initial, newPassword: replacement }).expect(204)
  await other.get('/api/orders').expect(401)
  await agent.get('/api/orders').expect(401)
  const restarted = request(createApp(db, initial))
  await login(restarted, initial).expect(401)
  await login(restarted, replacement).expect(204)
  const stored = db.prepare('SELECT hash, salt FROM operator_password').get()
  expect(stored.salt).toHaveLength(16)
  expect(stored.hash).toHaveLength(32)
})

test('only one simultaneous change can use the old password', async () => {
  const results = await Promise.all([replacement, 'another-test-password'].map(newPassword =>
    agent.post(path).send({ currentPassword: initial, newPassword })))
  expect(results.filter(result => result.status === 204)).toHaveLength(1)
  expect([401, 403]).toContain(results.find(result => result.status !== 204).status)
})
