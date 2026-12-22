import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import authRoutes from './routes/auth.js'
import serviceRoutes from './routes/services.js'
import appointmentRoutes from './routes/appointments.js'
import staffRoutes from './routes/staff.js'
import paymentRoutes from './routes/payments.js'
import adminRoutes from './routes/admin.js'
import offersRoutes from './routes/offers.js'
import packagesRoutes from './routes/packages.js'
import { errorHandler } from './middleware/error.js'

const app = express()
app.use(helmet())
const configuredOrigins = process.env.FRONTEND_URL?.split(',').map(origin => origin.trim().replace(/\/$/, '')) ?? []
const allowedOrigins = new Set([
  ...configuredOrigins,
  ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173']),
])
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin.replace(/\/$/, ''))) return callback(null, true)
    return callback(new Error(`Origin ${origin} is not allowed by CORS`))
  },
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 200, standardHeaders: 'draft-7', legacyHeaders: false }))

app.get('/api/health', (_req, res) => res.json({ success: true, message: 'Luxe API is running' }))
app.use('/api/auth', authRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/appointments', appointmentRoutes)
app.use('/api/staff', staffRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/offers', offersRoutes)
app.use('/api/packages', packagesRoutes)
app.use('/api/admin', adminRoutes)
app.use(errorHandler)

const port = Number(process.env.PORT || 5000)
app.listen(port, () => console.log(`Luxe API listening on http://localhost:${port}`))

export default app
