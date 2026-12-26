const { randomBytes } = require('node:crypto')
const { writeFileSync } = require('node:fs')

const password = randomBytes(24).toString('base64url')
try {
  writeFileSync('.env', 'DASHBOARD_PASSWORD=' + password + '\n', { flag: 'wx', mode: 0o600 })
  console.log('Created backend/.env. Open it locally to get the password for operator.')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('Existing .env preserved. Check that it contains DASHBOARD_PASSWORD.')
}
