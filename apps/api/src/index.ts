import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { meRouter } from './routes/me.js'
import { dashboardRouter } from './routes/dashboard.js'
import { errorHandler } from './middleware/error-handler.js'

const app = express()
const port = Number(process.env.PORT ?? 5000)

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_request, response) => {
  response.status(200).json({
    status: 'ok',
    service: 'linguanest-api',
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/me', meRouter)
app.use('/api/dashboard', dashboardRouter)
app.use(errorHandler)

app.listen(port, () => {
  console.info(`LinguaNest API listening on http://localhost:${port}`)
})
