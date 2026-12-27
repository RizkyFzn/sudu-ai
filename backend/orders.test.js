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

test('edits fields, recalculates priority and leaves invalid edits unapplied', async () => {
  const { body } = await api.post(path).send(order)
  const url = path + '/' + body.orderId
  const updated = await api.patch(url).send({ productName: '  Motor  ', quantity: 2000, status: 'In Progress' }).expect(200)
  expect(updated.body).toMatchObject({ orderId: body.orderId, productName: 'Motor', quantity: 2000,
    priorityScore: 20, dueDate: order.dueDate, status: 'In Progress' })
  for (const invalid of [{ quantity: 0 }, { dueDate: '2000-01-01' }, { productName: ' ' }, { id: 77 }, {}, { archived: 1 }]) {
    await api.patch(url).send(invalid).expect(400)
  }
  expect((await api.get(path)).body).toEqual([updated.body])
})

test('archives separately from status, blocks edits and restores the original order', async () => {
  const { body } = await api.post(path).send(order)
  const url = path + '/' + body.orderId
  await api.patch(url).send({ status: 'Completed' }).expect(200)
  await api.patch(url).send({ archived: true }).expect(200)
  expect((await api.get(path)).body).toEqual([])
  const archived = await api.get(path).query({ archived: 'true' }).expect(200)
  expect(archived.body[0]).toMatchObject({ orderId: body.orderId, status: 'Completed', archived: true })
  await api.patch(url).send({ status: 'Pending' }).expect(409)
  await api.patch(url).send({ archived: false }).expect(200)
  expect((await api.get(path)).body[0]).toMatchObject({ archived: false, status: 'Completed' })
})

test('permanently deletes an archived order without recycling its ID', async () => {
  const { body } = await api.post(path).send(order)
  const url = path + '/' + body.orderId
  await request(app).delete(url).expect(401)
  await api.patch(url).send({ archived: true }).expect(200)
  await api.delete(url).expect(204)
  await api.delete(url).send({}).expect(404)
  expect((await api.get(path).query({ archived: 'all' })).body).toEqual([])
  expect((await api.post(path).send(order)).body.orderId).not.toBe(body.orderId)
})

test('can edit quantity without changing an existing overdue due date', async () => {
  const { body } = await api.post(path).send(order)
  db.prepare('UPDATE orders SET dueDate = ?').run('2020-01-01')
  const updated = await api.patch(path + '/' + body.orderId).send({ quantity: 90 }).expect(200)
  expect(updated.body.dueDate).toBe('2020-01-01')
})

test('migrates legacy orders once, preserving IDs, data, and existing credentials', () => {
  const fs = require('node:fs')
  const os = require('node:os')
  const Database = require('better-sqlite3')
  const dir = fs.mkdtempSync(require('node:path').join(os.tmpdir(), 'po-migration-'))
  const file = require('node:path').join(dir, 'test.sqlite')
  let old = new Database(file)
  try {
    old.exec(`
      CREATE TABLE orders(id INTEGER PRIMARY KEY,productName TEXT,quantity INTEGER,dueDate TEXT,status TEXT);
      CREATE TABLE operator_password(id INTEGER PRIMARY KEY,salt BLOB,hash BLOB);
      INSERT INTO operator_password VALUES(1,x'1234',x'5678');
      INSERT INTO orders VALUES(43,'Drive',30,'2021-01-01','Completed');
    `)
    old.close()
    old = require('./db')(file)
    expect(old.prepare('SELECT * FROM orders').get()).toEqual({
      id: 43, productName: 'Drive', quantity: 30, dueDate: '2021-01-01', status: 'Completed', archived: 0
    })
    old.exec('UPDATE orders SET archived=1')
    old.close()
    old = require('./db')(file)
    expect(old.prepare('SELECT archived FROM orders').get().archived).toBe(1)
    expect(old.prepare('SELECT hex(hash) AS value FROM operator_password').get().value).toBe('5678')
    old.exec("DELETE FROM orders; INSERT INTO orders(productName,quantity,dueDate) VALUES('Hub',12,'2099-12-31')")
    expect(old.prepare('SELECT id FROM orders').get().id).toBe(44)
  } finally {
    if (old.open) old.close()
    fs.unlinkSync(file)
    fs.rmdirSync(dir)
  }
})
