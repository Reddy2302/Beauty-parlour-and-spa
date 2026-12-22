import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.get('/', async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const services = await prisma.service.findMany({
      where: {
        isActive: true,
        ...(category ? { category: { name: category } } : {}),
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
      include: { category: true },
      orderBy: { name: 'asc' },
    })
    res.json({ success: true, data: services })
  } catch (error) { next(error) }
})

router.get('/:id', async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const service = await prisma.service.findUnique({ where: { id }, include: { category: true } })
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' })
    res.json({ success: true, data: service })
  } catch (error) { next(error) }
})

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const body = z.object({
      categoryId: z.string(), name: z.string().min(2), description: z.string(),
      durationMinutes: z.number().int().positive(), price: z.number().positive(),
      discountPrice: z.number().positive().optional(), imageUrl: z.string().url().optional(),
    }).parse(req.body)
    const service = await prisma.service.create({ data: body })
    res.status(201).json({ success: true, data: service })
  } catch (error) { next(error) }
})

router.put('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const body = z.object({
      name: z.string().min(2).optional(), description: z.string().optional(),
      durationMinutes: z.number().int().positive().optional(), price: z.number().positive().optional(),
      discountPrice: z.number().positive().optional(), isActive: z.boolean().optional(),
    }).parse(req.body)
    res.json({ success: true, data: await prisma.service.update({ where: { id }, data: body }) })
  } catch (error) { next(error) }
})

router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    await prisma.service.update({ where: { id }, data: { isActive: false } })
    res.json({ success: true, message: 'Service archived' })
  } catch (error) { next(error) }
})

export default router
