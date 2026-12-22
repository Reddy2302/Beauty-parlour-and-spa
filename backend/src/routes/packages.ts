import { Router } from 'express'
import { prisma } from '../config/prisma.js'

const router = Router()

router.get('/', async (_req, res, next) => {
  try {
    const packages = await prisma.servicePackage.findMany({
      where: {
        isActive: true,
        services: { some: {} },
        AND: [{ services: { every: { service: { isActive: true } } } }],
      },
      include: { services: { include: { service: { include: { category: true } } } } },
      orderBy: { discountPercent: 'desc' },
    })
    const data = packages.map(servicePackage => {
      const subtotal = servicePackage.services.reduce(
        (sum, entry) => sum + Number(entry.service.discountPrice ?? entry.service.price) * entry.quantity,
        0,
      )
      const discountAmount = Math.round(subtotal * servicePackage.discountPercent) / 100
      return {
        ...servicePackage,
        subtotal,
        discountAmount,
        totalAmount: Math.max(0, subtotal - discountAmount),
        durationMinutes: servicePackage.services.reduce(
          (total, entry) => total + entry.service.durationMinutes * entry.quantity,
          0,
        ),
      }
    })
    res.json({ success: true, data })
  } catch (error) { next(error) }
})

export default router
