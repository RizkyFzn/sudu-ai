module.exports = function errors(err, req, res, next) {
  if (res.headersSent) return next(err)
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({
      error: 'Invalid request',
      details: err.details || 'Check the JSON format and request size.'
    })
  }
  console.error(err)
  res.status(500).json({ error: 'Internal server error', details: 'Please try again later.' })
}
