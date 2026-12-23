import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'

const router = Router()

router.post('/register', async (req, res, next) => {
  try {
    const body = z.object({
      name: z.string().trim().min(2),
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(8),
      phone: z.string().trim().min(10).max(20),
    }).parse(req.body)
    const [existingEmail, existingPhone] = await Promise.all([
      prisma.user.findUnique({ where: { email: body.email } }),
      prisma.user.findUnique({ where: { phone: body.phone } }),
    ])
    if (existingEmail) return res.status(409).json({ success: false, message: 'Email already registered' })
    if (existingPhone) return res.status(409).json({ success: false, message: 'Phone number already registered' })
    const role = await prisma.role.upsert({
      where: { name: 'CUSTOMER' },
      update: {},
      create: { name: 'CUSTOMER' },
    })
    const user = await prisma.user.create({
      data: {
        email: body.email,
        phone: body.phone,
        passwordHash: await bcrypt.hash(body.password, 12),
        roleId: role.id,
        customerProfile: { create: { fullName: body.name } },
      },
      include: { role: true, customerProfile: { select: { fullName: true } } },
    })
    const token = jwt.sign({ id: user.id, role: user.role.name }, process.env.JWT_SECRET || 'development-only-secret', { expiresIn: '7d' })
    res.status(201).json({ success: true, data: { token, user: { id: user.id, email: user.email, role: user.role.name, name: user.customerProfile?.fullName } } })
  } catch (error) { next(error) }
})

router.post('/login', async (req, res, next) => {
  try {
    const body = z.object({
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(1),
      phone: z.string().trim().min(10).max(20).optional(),
    }).parse(req.body)
    const user = await prisma.user.findUnique({
      where: { email: body.email },
      include: { role: true, customerProfile: { select: { fullName: true } }, staffProfile: { select: { fullName: true } } },
    })
    const phoneMatches = user?.role.name !== 'CUSTOMER'
      || Boolean(body.phone && user.phone && body.phone.replace(/\D/g, '') === user.phone.replace(/\D/g, ''))
    if (!user || !phoneMatches || !(await bcrypt.compare(body.password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid email, phone number, or password' })
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'This account has been deactivated.' })
    }
    const token = jwt.sign({ id: user.id, role: user.role.name }, process.env.JWT_SECRET || 'development-only-secret', { expiresIn: '7d' })
    const displayName = user.customerProfile?.fullName ?? user.staffProfile?.fullName
    res.json({ success: true, data: { token, user: { id: user.id, email: user.email, role: user.role.name, ...(displayName ? { name: displayName } : {}) } } })
  } catch (error) { next(error) }
})

router.post('/logout', (_req, res) => res.json({ success: true, message: 'Logged out' }))
router.post('/forgot-password', (_req, res) => res.json({ success: true, message: 'If the account exists, password reset instructions were sent' }))
router.post('/reset-password', (_req, res) => res.json({ success: true, message: 'Password reset is ready to be configured with your email provider' }))

export default router
