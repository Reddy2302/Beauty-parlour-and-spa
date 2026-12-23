import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import type { Server } from 'node:http'

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    role: {
      upsert: vi.fn(),
    },
    payment: { aggregate: vi.fn() },
    customerProfile: { count: vi.fn() },
    appointment: { count: vi.fn() },
    staffProfile: { count: vi.fn() },
  },
}))

vi.mock('../src/config/prisma.js', () => ({
  prisma: mockPrisma,
}))

import authRoutes from '../src/routes/auth.js'
import adminRoutes from '../src/routes/admin.js'
import { errorHandler } from '../src/middleware/error.js'

let server: Server
let baseUrl = ''

beforeAll(async () => {
  const app = express()
  app.use(express.json())
  app.use('/api/auth', authRoutes)
  app.use('/api/admin', adminRoutes)
  app.use(errorHandler)
  await new Promise<void>(resolve => {
    server = app.listen(0, () => {
      const address = server.address()
      if (address && typeof address === 'object') {
        baseUrl = `http://127.0.0.1:${address.port}`
      }
      resolve()
    })
  })
})

afterAll(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()))
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Authentication & Admin Access', () => {
  it('logs in valid admin with normalized email and accesses admin dashboard', async () => {
    const hash = await bcrypt.hash('StrongAdminPass123!', 10)
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@luxespa.local',
      phone: null,
      passwordHash: hash,
      isActive: true,
      role: { name: 'ADMIN' },
      customerProfile: null,
      staffProfile: null,
    })

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '  Admin@LuxeSpa.local ', password: 'StrongAdminPass123!' }),
    })
    const loginBody = await loginRes.json()
    expect(loginRes.status).toBe(200)
    expect(loginBody.success).toBe(true)
    expect(loginBody.data.user.role).toBe('ADMIN')
    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { email: 'admin@luxespa.local' },
    }))

    mockPrisma.payment.aggregate.mockResolvedValue({ _sum: { amount: 5000 } })
    mockPrisma.customerProfile.count.mockResolvedValue(3)
    mockPrisma.appointment.count.mockResolvedValue(2)
    mockPrisma.staffProfile.count.mockResolvedValue(3)

    const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${loginBody.data.token}` },
    })
    const dashBody = await dashRes.json()
    expect(dashRes.status).toBe(200)
    expect(dashBody.data.totalRevenue).toBe(5000)
  })

  it('rejects invalid admin email with 401', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null)
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'missing@luxespa.local', password: 'StrongAdminPass123!' }),
    })
    expect(res.status).toBe(401)
  })

  it('rejects incorrect password with 401', async () => {
    const hash = await bcrypt.hash('StrongAdminPass123!', 10)
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@luxespa.local',
      phone: null,
      passwordHash: hash,
      isActive: true,
      role: { name: 'ADMIN' },
      customerProfile: null,
      staffProfile: null,
    })
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@luxespa.local', password: 'WrongPassword!' }),
    })
    expect(res.status).toBe(401)
  })

  it('rejects empty email or empty password with 422', async () => {
    const emptyEmail = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '', password: 'StrongAdminPass123!' }),
    })
    expect(emptyEmail.status).toBe(422)

    const emptyPassword = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@luxespa.local', password: '' }),
    })
    expect(emptyPassword.status).toBe(422)
  })

  it('rejects deactivated admin account with 403', async () => {
    const hash = await bcrypt.hash('StrongAdminPass123!', 10)
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@luxespa.local',
      phone: null,
      passwordHash: hash,
      isActive: false,
      role: { name: 'ADMIN' },
      customerProfile: null,
      staffProfile: null,
    })
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@luxespa.local', password: 'StrongAdminPass123!' }),
    })
    expect(res.status).toBe(403)
  })

  it('blocks non-admin customer from accessing admin dashboard with 403', async () => {
    const customerToken = jwt.sign({ id: 'cust-1', role: 'CUSTOMER' }, process.env.JWT_SECRET || 'development-only-secret', { expiresIn: '1h' })
    const res = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
    expect(res.status).toBe(403)
  })

  it('blocks unauthenticated or expired token from admin dashboard with 401', async () => {
    const unauth = await fetch(`${baseUrl}/api/admin/dashboard`)
    expect(unauth.status).toBe(401)

    const expiredToken = jwt.sign({ id: 'admin-1', role: 'ADMIN' }, process.env.JWT_SECRET || 'development-only-secret', { expiresIn: -10 })
    const expired = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    })
    expect(expired.status).toBe(401)
  })

  it('returns 503 when database is unavailable', async () => {
    const dbError = Object.assign(new Error('Connection refused'), { name: 'PrismaClientInitializationError', code: 'P1001' })
    mockPrisma.user.findUnique.mockRejectedValue(dbError)
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@luxespa.local', password: 'StrongAdminPass123!' }),
    })
    expect(res.status).toBe(503)
  })

  it('supports customer login and logout', async () => {
    const hash = await bcrypt.hash('CustomerPass123!', 10)
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'cust-1',
      email: 'guest@example.com',
      phone: '9876543210',
      passwordHash: hash,
      isActive: true,
      role: { name: 'CUSTOMER' },
      customerProfile: { fullName: 'Priya' },
      staffProfile: null,
    })
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guest@example.com', phone: '9876543210', password: 'CustomerPass123!' }),
    })
    expect(loginRes.status).toBe(200)
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' })
    expect(logoutRes.status).toBe(200)
  })
})
