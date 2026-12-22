import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js'

const router = Router()

class CouponUnavailableError extends Error {}

router.get('/availability', async (req, res, next) => {
  try {
    const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(req.query.date)
    const staffId = typeof req.query.staffId === 'string' ? req.query.staffId : undefined
    const day = new Date(`${date}T00:00:00.000Z`)
    const existing = await prisma.appointment.findMany({
      where: { appointmentAt: { gte: day, lt: new Date(day.getTime() + 86400000) }, status: { not: 'CANCELLED' }, ...(staffId ? { staffId } : {}) },
      select: { appointmentAt: true, services: { select: { quantity: true, service: { select: { durationMinutes: true } } } } },
    })
    const busyIntervals = existing.map(item => {
      const durationMinutes = item.services.reduce((total, entry) => total + entry.quantity * entry.service.durationMinutes, 0)
      return {
        startAt: item.appointmentAt.toISOString(),
        endAt: new Date(item.appointmentAt.getTime() + durationMinutes * 60000).toISOString(),
      }
    })
    res.json({ success: true, data: busyIntervals })
  } catch (error) { next(error) }
})

router.post('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({
      serviceIds: z.array(z.string()).default([]),
      packageId: z.string().optional(),
      staffId: z.string().optional(),
      appointmentAt: z.string().datetime(),
      notes: z.string().optional(),
      couponCode: z.string().trim().min(2).max(32).optional(),
    }).parse(req.body)
    if (body.packageId && body.serviceIds.length) {
      return res.status(422).json({ success: false, message: 'Choose a package or individual services, not both' })
    }
    if (!body.packageId && body.serviceIds.length === 0) {
      return res.status(422).json({ success: false, message: 'Select at least one service or package' })
    }
    if (body.packageId && body.couponCode) {
      return res.status(422).json({ success: false, message: 'Offer codes cannot be combined with package pricing' })
    }
    const customer = await prisma.customerProfile.findUnique({ where: { userId: req.user!.id } })
    if (!customer) return res.status(404).json({ success: false, message: 'Customer profile not found' })
    const appointmentAt = new Date(body.appointmentAt)
    const servicePackage = body.packageId ? await prisma.servicePackage.findFirst({
      where: { id: body.packageId, isActive: true },
      include: { services: { include: { service: true } } },
    }) : null
    if (body.packageId && (!servicePackage || !servicePackage.services.length || servicePackage.services.some(entry => !entry.service.isActive))) {
      return res.status(422).json({ success: false, message: 'This package is unavailable' })
    }
    const services = servicePackage
      ? servicePackage.services.map(entry => entry.service)
      : await prisma.service.findMany({ where: { id: { in: body.serviceIds }, isActive: true } })
    if (!servicePackage && services.length !== body.serviceIds.length) {
      return res.status(422).json({ success: false, message: 'One or more services are unavailable' })
    }
    const serviceRows = servicePackage
      ? servicePackage.services.map(entry => ({ service: entry.service, quantity: entry.quantity }))
      : services.map(service => ({ service, quantity: 1 }))
    const durationMinutes = serviceRows.reduce((total, entry) => total + entry.quantity * entry.service.durationMinutes, 0)
    const dayStart = new Date(appointmentAt)
    dayStart.setUTCHours(0, 0, 0, 0)
    const existing = await prisma.appointment.findMany({
      where: {
        appointmentAt: { gte: dayStart, lt: new Date(dayStart.getTime() + 86400000) },
        status: { not: 'CANCELLED' },
        ...(body.staffId ? { staffId: body.staffId } : {}),
      },
      include: { services: { include: { service: true } } },
    })
    const requestedEnd = appointmentAt.getTime() + durationMinutes * 60000
    const overlaps = existing.some(item => {
      const existingDuration = item.services.reduce((total, entry) => total + entry.quantity * entry.service.durationMinutes, 0)
      const existingEnd = item.appointmentAt.getTime() + existingDuration * 60000
      return appointmentAt.getTime() < existingEnd && item.appointmentAt.getTime() < requestedEnd
    })
    if (overlaps) return res.status(409).json({ success: false, message: 'This time overlaps an existing appointment' })
    const subtotal = serviceRows.reduce((sum, entry) => sum + Number(entry.service.discountPrice ?? entry.service.price) * entry.quantity, 0)
    const coupon = body.couponCode ? await prisma.coupon.findUnique({ where: { code: body.couponCode.toUpperCase() } }) : null
    const now = new Date()
    if (body.couponCode && (!coupon || !coupon.isActive || coupon.validFrom > now || coupon.validUntil < now)) {
      return res.status(422).json({ success: false, message: 'This offer code is invalid or has expired' })
    }
    if (coupon?.usageLimit !== null && coupon && coupon.usedCount >= coupon.usageLimit) {
      return res.status(422).json({ success: false, message: 'This offer has reached its redemption limit' })
    }
    const percentDiscount = servicePackage
      ? subtotal * servicePackage.discountPercent / 100
      : coupon ? subtotal * coupon.discountPercent / 100 : 0
    const discountAmount = Math.round(Math.min(percentDiscount, Number(coupon?.maxDiscount ?? percentDiscount)) * 100) / 100
    const total = Math.max(0, subtotal - discountAmount)
    const bookingNumber = `LX-${Date.now().toString(36).toUpperCase()}`
    const appointment = await prisma.$transaction(async transaction => {
      if (coupon) {
        const redemption = await transaction.coupon.updateMany({
          where: {
            id: coupon.id,
            isActive: true,
            validFrom: { lte: now },
            validUntil: { gte: now },
            ...(coupon.usageLimit !== null ? { usedCount: { lt: coupon.usageLimit } } : {}),
          },
          data: { usedCount: { increment: 1 } },
        })
        if (redemption.count !== 1) throw new CouponUnavailableError('This offer is no longer available')
      }
      return transaction.appointment.create({
        data: {
          bookingNumber, customerId: customer.id, staffId: body.staffId,
          appointmentAt, notes: body.notes, totalAmount: total, discountAmount,
          ...(coupon ? { couponId: coupon.id } : {}),
          ...(servicePackage ? { packageId: servicePackage.id } : {}),
          services: {
            create: serviceRows.map(({ service, quantity }) => ({
              serviceId: service.id,
              quantity,
              price: service.discountPrice ?? service.price,
            })),
          },
        },
        include: { services: { include: { service: true } }, customer: true, coupon: true, servicePackage: true },
      })
    })
    res.status(201).json({ success: true, data: appointment })
  } catch (error) {
    if (error instanceof CouponUnavailableError) return res.status(409).json({ success: false, message: error.message })
    next(error)
  }
})

router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const where = req.user!.role === 'CUSTOMER'
      ? { customer: { userId: req.user!.id } }
      : req.user!.role === 'STAFF'
        ? { staff: { userId: req.user!.id } }
        : {}
    const appointments = await prisma.appointment.findMany({
      where, include: { customer: true, staff: true, servicePackage: true, services: { include: { service: true } }, payment: true },
      orderBy: { appointmentAt: 'desc' },
    })
    res.json({ success: true, data: appointments })
  } catch (error) { next(error) }
})

router.put('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const body = z.object({
      appointmentAt: z.string().datetime().optional(),
      status: z.enum(['PENDING','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED','NO_SHOW']).optional(),
      notes: z.string().optional(),
    }).parse(req.body)
    const existing = await prisma.appointment.findUnique({ where: { id } })
    if (!existing) return res.status(404).json({ success: false, message: 'Appointment not found' })
    if (req.user!.role === 'CUSTOMER') {
      const customer = await prisma.customerProfile.findUnique({ where: { userId: req.user!.id } })
      if (!customer || existing.customerId !== customer.id) return res.status(403).json({ success: false, message: 'Access denied' })
      if (body.status && body.status !== 'CANCELLED') return res.status(403).json({ success: false, message: 'Customers may only cancel their appointments' })
    } else if (req.user!.role === 'STAFF') {
      const staff = await prisma.staffProfile.findUnique({ where: { userId: req.user!.id } })
      if (!staff || existing.staffId !== staff.id) return res.status(403).json({ success: false, message: 'Access denied' })
      if (body.status && !['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW'].includes(body.status)) {
        return res.status(403).json({ success: false, message: 'Staff cannot set this appointment status' })
      }
    } else if (req.user!.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied' })
    }
    if (body.appointmentAt) {
      const appointmentAt = new Date(body.appointmentAt)
      const dayStart = new Date(appointmentAt)
      dayStart.setUTCHours(0, 0, 0, 0)
      const [serviceRows, candidates] = await Promise.all([
        prisma.appointmentService.findMany({ where: { appointmentId: existing.id }, include: { service: true } }),
        prisma.appointment.findMany({
          where: {
            id: { not: existing.id },
            appointmentAt: { gte: dayStart, lt: new Date(dayStart.getTime() + 86400000) },
            status: { not: 'CANCELLED' },
            ...(existing.staffId ? { staffId: existing.staffId } : {}),
          },
          include: { services: { include: { service: true } } },
        }),
      ])
      const durationMinutes = serviceRows.reduce((total, entry) => total + entry.quantity * entry.service.durationMinutes, 0)
      const requestedEnd = appointmentAt.getTime() + durationMinutes * 60000
      const overlaps = candidates.some(item => {
        const existingDuration = item.services.reduce((total, entry) => total + entry.quantity * entry.service.durationMinutes, 0)
        const existingEnd = item.appointmentAt.getTime() + existingDuration * 60000
        return appointmentAt.getTime() < existingEnd && item.appointmentAt.getTime() < requestedEnd
      })
      if (overlaps) return res.status(409).json({ success: false, message: 'This time overlaps an existing appointment' })
    }
    const appointment = await prisma.appointment.update({
      where: { id: existing.id },
      data: { ...(body.appointmentAt ? { appointmentAt: new Date(body.appointmentAt) } : {}), ...(body.status ? { status: body.status } : {}), ...(body.notes !== undefined ? { notes: body.notes } : {}) },
    })
    res.json({ success: true, data: appointment })
  } catch (error) { next(error) }
})

router.delete('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const appointment = await prisma.appointment.findUnique({ where: { id } })
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' })
    if (req.user!.role === 'CUSTOMER') {
      const customer = await prisma.customerProfile.findUnique({ where: { userId: req.user!.id } })
      if (!customer || appointment.customerId !== customer.id) return res.status(403).json({ success: false, message: 'Access denied' })
    } else if (req.user!.role === 'STAFF') {
      const staff = await prisma.staffProfile.findUnique({ where: { userId: req.user!.id } })
      if (!staff || appointment.staffId !== staff.id) return res.status(403).json({ success: false, message: 'Access denied' })
    } else if (req.user!.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied' })
    }
    await prisma.appointment.update({ where: { id }, data: { status: 'CANCELLED' } })
    res.json({ success: true, message: 'Appointment cancelled' })
  } catch (error) { next(error) }
})

export default router
