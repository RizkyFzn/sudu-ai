import { createServer } from 'node:http'
import { once } from 'node:events'
import { test as base, expect } from '@playwright/test'
import { createServer as createVite } from 'vite'
import vue from '@vitejs/plugin-vue'
import createApp from '../../backend/app.js'
import openDatabase from '../../backend/db/index.js'

export { expect }
export const credentials = { username: 'operator', password: 'isolated-browser-test-key' }
export const test = base.extend({
  vite: [async ({}, use) => {
    // Avoid the development proxy: requests must never reach the live API.
    const vite = await createVite({
      configFile: false,
      plugins: [vue()],
      server: { middlewareMode: true, hmr: false }
    })
    try {
      await use(vite)
    } finally {
      await vite.close()
    }
  }, { scope: 'worker' }],

  baseURL: async ({ vite }, use) => {
    const db = openDatabase(':memory:')
    const api = createApp(db, credentials.password)
    const server = createServer((req, res) => {
      if (req.url.startsWith('/api/')) api(req, res)
      else vite.middlewares(req, res)
    })
    try {
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
      await use('http://127.0.0.1:' + server.address().port)
    } finally {
      server.closeAllConnections()
      server.close()
      db.close()
    }
  }
})
