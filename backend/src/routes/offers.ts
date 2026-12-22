import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'

const router = Router()

router.get('/', async (_req, res, next) => {
  try {
    const now = new Date()
    const offers = await prisma.coupon.findMany({
      where: {
        isActive: true,
        validFrom: { lte: now },
        validUntil: { gte: now },
      },
      select: {
        id: true,
        code: true,
        title: true,
        description: true,
        discountPercent: true,
        maxDiscount: true,
        validUntil: true,
        usageLimit: true,
        usedCount: true,
      },
      orderBy: { discountPercent: 'desc' },
    })
    res.json({
      success: true,
      data: offers
        .filter(offer => offer.usageLimit === null || offer.usedCount < offer.usageLimit)
        .map(({ usageLimit: _usageLimit, usedCount: _usedCount, ...offer }) => offer),
    })
  } catch (error) { next(error) }
})

router.post('/validate', async (req, res, next) => {
  try {
    const body = z.object({
      code: z.string().trim().min(2).max(32),
      serviceIds: z.array(z.string()).min(1),
    }).parse(req.body)
    const now = new Date()
    const coupon = await prisma.coupon.findUnique({ where: { code: body.code.toUpperCase() } })
    if (!coupon || !coupon.isActive || coupon.validFrom > now || coupon.validUntil < now) {
      return res.status(422).json({ success: false, message: 'This offer code is invalid or has expired' })
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return res.status(422).json({ success: false, message: 'This offer has reached its redemption limit' })
    }
    const services = await prisma.service.findMany({ where: { id: { in: body.serviceIds }, isActive: true } })
    if (services.length !== body.serviceIds.length) return res.status(422).json({ success: false, message: 'One or more selected services are unavailable' })
    const subtotal = services.reduce((total, service) => total + Number(service.discountPrice ?? service.price), 0)
    const percentDiscount = subtotal * coupon.discountPercent / 100
    const discountAmount = Math.round(Math.min(percentDiscount, Number(coupon.maxDiscount ?? percentDiscount)) * 100) / 100
    res.json({
      success: true,
      data: {
        code: coupon.code,
        title: coupon.title,
        discountPercent: coupon.discountPercent,
        discountAmount,
        totalAmount: Math.max(0, subtotal - discountAmount),
      },
    })
  } catch (error) { next(error) }
})

export default router
