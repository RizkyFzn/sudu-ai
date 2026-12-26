const request = require('supertest')
const db = require('./db')(':memory:')
const password = 'local-test-credential'
const app = require('./app')(db, password)
const api = request.agent(app)
const credentials = { username: 'operator', password }

beforeAll(() => api.post('/api/login').send(credentials).expect(204))
const { priority } = require('./services/orders')
const path = '/api/orders'
const order = { productName: 'Rotor', quantity: 100, dueDate: '2099-02-12' }

beforeEach(() => db.prepare('DELETE FROM orders').run())
afterAll(() => db.close())

test('creates a pending order with a readable ID', async () => {
  const { body } = await api.post(path).send(order).expect(201)
  expect(body).toMatchObject({ ...order, status: 'Pending', orderId: 'PO-00001' })
})

test.each([{ quantity: -2 }, { productName: undefined }, { dueDate: '2099-02-29' },
  { dueDate: '2000-01-01' }])('rejects %j', async invalid => {
  const { body } = await api.post(path).send({ ...order, ...invalid }).expect(400)
  expect(body.details).toBeTruthy()
})

test('lists, filters and sorts orders', async () => {
  await api.post(path).send(order)
  await api.post(path).send({ ...order, quantity: 900, dueDate: '2099-03-01' })
  const list = await api.get(path).query({ status: 'Pending', sort: 'dueDate' }).expect(200)
  expect(list.body.map(row => row.quantity)).toEqual([100, 900])
  const ranked = await api.get(path).query({ sort: 'priorityScore' }).expect(200)
  expect(ranked.body[0].quantity).toBe(900)
  expect((await api.get(path).query({ status: 'Completed' })).body).toEqual([])
})

test('updates by public ID and rejects unknown statuses and missing orders', async () => {
  const { body } = await api.post(path).send(order)
  const url = path + '/' + body.orderId
  await api.patch(url).send({ status: 'Lost' }).expect(400)
  await api.patch(url).send({ status: 'In Progress' }).expect(200)
  expect((await api.get(path)).body[0].status).toBe('In Progress')
  await api.patch(path + '/999').send({ status: 'Completed' }).expect(404)
})

test('priority rewards urgency and volume and caps at 100', () => {
  expect(priority(4000, '2026-01-01', '2026-01-02')).toEqual({ priorityScore: 100, priorityLabel: 'High' })
  expect(priority(900, '2026-01-07', '2026-01-02')).toEqual({ priorityScore: 44, priorityLabel: 'Medium' })
})

test.each(['get', 'post', 'patch'])('protects %s without a session', async method => {
  const url = method === 'patch' ? path + '/PO-00001' : path
  await request(app)[method](url).expect(401)
})

test('rejects incorrect credentials and forged cookies', async () => {
  await request(app).post('/api/login').send({ ...credentials, password: 'invalid' }).expect(401)
  await request(app).get(path).set('Cookie', 'session=fake').expect(401)
})

test('logout invalidates a previously issued session on the server', async () => {
  const login = await request(app).post('/api/login').send(credentials).expect(204)
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  await request(app).get(path).set('Cookie', cookie).expect(200)
  await request(app).post('/api/logout').set('Cookie', cookie).send({}).expect(204)
  await request(app).get(path).set('Cookie', cookie).expect(401)
})

test('rejects an expired session even if the client keeps its cookie', async () => {
  const login = await request(app).post('/api/login').send(credentials).expect(204)
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  const clock = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 8 * 3600000)
  try {
    await request(app).get(path).set('Cookie', cookie).expect(401)
  } finally {
    clock.mockRestore()
  }
})
