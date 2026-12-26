const db = require('./db')()
const app = require('./app')(db)
const port = Number(process.env.PORT || 3000)
app.listen(port, '127.0.0.1', () => console.log('Orders API listening on port', port))
