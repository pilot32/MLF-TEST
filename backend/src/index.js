require('dotenv').config()

const path = require('path')
const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
const { connectDatabase } = require('./config/db')
const { seed } = require('./seed')
const templateRoutes = require('./routes/templateRoutes')
const intakeRoutes = require('./routes/intakeRoutes')
const portalRoutes = require('./routes/portalRoutes')
// Assumed email module: adjust the path and the function name to match your project
const emailService = require('./services/emailService')

const app = express()
const port = process.env.PORT || 5000
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
const corsOrigins = [
  'http://localhost:5173',
  'https://mlf-test.vercel.app',
  clientUrl,
  ...(process.env.CORS_ORIGINS || '').split(','),
]
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)

// Tracks whether the email service was set up successfully at startup
let emailStatus = { connected: false, error: null }

const MONGO_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState
  const dbName = mongoose.connection.name || null
  const environment = dbName && dbName.toLowerCase().includes('prod')
    ? 'prod'
    : dbName && dbName.toLowerCase().includes('test')
      ? 'test'
      : 'unknown'

  return {
    connected: readyState === 1,
    state: MONGO_STATES[readyState] || 'unknown',
    databaseName: dbName,
    environment,
    host: mongoose.connection.host || null,
  }
}

async function checkEmailService() {
  try {
    if (typeof emailService.verify === 'function') {
      await emailService.verify()
    }
    emailStatus = { connected: true, error: null }
  } catch (error) {
    emailStatus = { connected: false, error: error.message }
  }
  return emailStatus
}

app.use(cors({ origin: corsOrigins }))
app.use(express.json({ limit: '2mb' }))
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')))

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.get('/api/status', async (_request, response) => {
  const database = getDatabaseStatus()
  const email = await checkEmailService()
  const healthy = database.connected && email.connected

  response.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    database,
    email,
  })
})

app.use('/api/templates', templateRoutes)
app.use('/api/intakes', intakeRoutes)
app.use('/api/portal', portalRoutes)

app.use((error, _request, response, _next) => {
  console.error(error)
  response.status(error.status || 500).json({ message: error.message || 'Internal server error' })
})

async function start() {
  await connectDatabase()
  await seed()
  await checkEmailService()
  console.log(`Database: ${mongoose.connection.name} | Email connected: ${emailStatus.connected}`)

  app.listen(port, () => {
    console.log(`Backend listening on port ${port}`)
  })
}

if (require.main === module) {
  start().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}

module.exports = app