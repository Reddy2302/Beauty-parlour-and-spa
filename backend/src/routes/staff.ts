import { Router } from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { prisma } from '../config/prisma.js'
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js'

const router = Router()

router.get('/public', async (_req, res, next) => {
  try {
    const staff = await prisma.staffProfile.findMany({
      where: { isActive: true, user: { isActive: true, email: { not: { endsWith: '@example.invalid' } } } },
      select: { id: true, fullName: true, specialization: true, imageUrl: true },
      orderBy: { fullName: 'asc' },
    })
    res.json({ success: true, data: staff })
  } catch (error) { next(error) }
})

router.get('/me', authenticate, authorize('STAFF'), async (req: AuthRequest, res, next) => {
  try {
    const profile = await prisma.staffProfile.findUnique({
      where: { userId: req.user!.id },
      include: {
        availability: { where: { date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } }, orderBy: [{ date: 'asc' }, { startTime: 'asc' }] },
        appointments: {
          where: { appointmentAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) }, status: { not: 'CANCELLED' } },
          include: { customer: true, services: { include: { service: true } } },
          orderBy: { appointmentAt: 'asc' },
        },
        user: { select: { email: true, phone: true } },
      },
    })
    if (!profile) return res.status(404).json({ success: false, message: 'Staff profile not found' })
    res.json({ success: true, data: profile })
  } catch (error) { next(error) }
})

router.post('/availability', authenticate, authorize('STAFF'), async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      startTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
      endTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    }).parse(req.body)
    if (body.endTime <= body.startTime) return res.status(422).json({ success: false, message: 'End time must be after start time' })
    const date = new Date(`${body.date}T00:00:00.000Z`)
    if (Number.isNaN(date.getTime()) || date.getTime() < new Date(new Date().toISOString().slice(0, 10)).getTime()) {
      return res.status(422).json({ success: false, message: 'Availability must be set for today or a future date' })
    }
    const staff = await prisma.staffProfile.findUnique({ where: { userId: req.user!.id } })
    if (!staff) return res.status(404).json({ success: false, message: 'Staff profile not found' })
    const conflictingAvailability = await prisma.staffAvailability.findFirst({
      where: {
        staffId: staff.id,
        date,
        startTime: { lt: body.endTime },
        endTime: { gt: body.startTime },
      },
    })
    if (conflictingAvailability) return res.status(409).json({ success: false, message: 'This availability overlaps an existing time range' })
    const availability = await prisma.staffAvailability.create({
      data: { staffId: staff.id, date, startTime: body.startTime, endTime: body.endTime },
    })
    res.status(201).json({ success: true, data: availability })
  } catch (error) { next(error) }
})

router.delete('/availability/:id', authenticate, authorize('STAFF'), async (req: AuthRequest, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const staff = await prisma.staffProfile.findUnique({ where: { userId: req.user!.id } })
    if (!staff) return res.status(404).json({ success: false, message: 'Staff profile not found' })
    const availability = await prisma.staffAvailability.findUnique({ where: { id } })
    if (!availability) return res.status(404).json({ success: false, message: 'Availability not found' })
    if (availability.staffId !== staff.id) return res.status(403).json({ success: false, message: 'Access denied' })
    await prisma.staffAvailability.delete({ where: { id } })
    res.json({ success: true, message: 'Availability removed' })
  } catch (error) { next(error) }
})

router.get('/', authenticate, authorize('ADMIN'), async (_req, res, next) => {
  try {
    res.json({ success: true, data: await prisma.staffProfile.findMany({ include: { user: { select: { email: true, isActive: true } } } }) })
  } catch (error) { next(error) }
})

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const body = z.object({ fullName: z.string().min(2), email: z.string().email(), password: z.string().min(8), phone: z.string().optional(), specialization: z.string(), bio: z.string().optional(), imageUrl: z.string().url().optional() }).parse(req.body)
    const role = await prisma.role.upsert({ where: { name: 'STAFF' }, update: {}, create: { name: 'STAFF' } })
    const staff = await prisma.user.create({
      data: {
        email: body.email, phone: body.phone, passwordHash: await bcrypt.hash(body.password, 12), roleId: role.id,
        staffProfile: { create: { fullName: body.fullName, specialization: body.specialization, bio: body.bio, imageUrl: body.imageUrl } },
      },
      include: { staffProfile: true },
    })
    res.status(201).json({ success: true, data: staff })
  } catch (error) { next(error) }
})

router.put('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const body = z.object({ fullName: z.string().optional(), specialization: z.string().optional(), bio: z.string().optional(), imageUrl: z.string().url().optional(), isActive: z.boolean().optional() }).parse(req.body)
    res.json({ success: true, data: await prisma.staffProfile.update({ where: { id }, data: body }) })
  } catch (error) { next(error) }
})

router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const staff = await prisma.staffProfile.update({ where: { id }, data: { isActive: false } })
    await prisma.user.update({ where: { id: staff.userId }, data: { isActive: false } })
    res.json({ success: true, message: 'Staff member archived' })
  } catch (error) { next(error) }
})

export default router
