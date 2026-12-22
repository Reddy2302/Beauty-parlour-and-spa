import { Router } from 'express'
import crypto from 'crypto'
import Razorpay from 'razorpay'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'
import { authenticate, AuthRequest } from '../middleware/auth.js'

const router = Router()

router.post('/create-order', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { appointmentId } = z.object({ appointmentId: z.string() }).parse(req.body)
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { payment: true, customer: { select: { userId: true } } },
    })
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' })
    if (req.user!.role === 'CUSTOMER' && appointment.customer.userId !== req.user!.id) {
      return res.status(403).json({ success: false, message: 'Access denied' })
    }
    if (!['CUSTOMER', 'ADMIN'].includes(req.user!.role)) return res.status(403).json({ success: false, message: 'Access denied' })
    if (appointment.payment?.status === 'PAID') return res.status(409).json({ success: false, message: 'Appointment has already been paid' })
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      const devOrderId = `dev_order_${Date.now()}`
      await prisma.payment.upsert({
        where: { appointmentId },
        update: { razorpayOrderId: devOrderId, amount: appointment.totalAmount },
        create: { appointmentId, razorpayOrderId: devOrderId, amount: appointment.totalAmount },
      })
      return res.json({ success: true, data: { mode: 'development', orderId: devOrderId, amount: Number(appointment.totalAmount) * 100, message: 'Development order only; configure Razorpay credentials to accept real payments.' } })
    }
    const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })
    const order = await razorpay.orders.create({ amount: Math.round(Number(appointment.totalAmount) * 100), currency: 'INR', receipt: appointment.bookingNumber })
    await prisma.payment.upsert({
      where: { appointmentId },
      update: { razorpayOrderId: order.id, amount: appointment.totalAmount },
      create: { appointmentId, razorpayOrderId: order.id, amount: appointment.totalAmount },
    })
    res.json({ success: true, data: { mode: 'live', orderId: order.id, amount: order.amount, keyId: process.env.RAZORPAY_KEY_ID } })
  } catch (error) { next(error) }
})

router.post('/verify', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({ appointmentId: z.string(), razorpayOrderId: z.string(), razorpayPaymentId: z.string(), razorpaySignature: z.string() }).parse(req.body)
    const secret = process.env.RAZORPAY_KEY_SECRET
    if (!secret) return res.status(503).json({ success: false, message: 'Payment verification is unavailable until Razorpay credentials are configured' })
    const payment = await prisma.payment.findUnique({
      where: { appointmentId: body.appointmentId },
      include: { appointment: { include: { customer: { select: { userId: true } } } } },
    })
    if (!payment) return res.status(404).json({ success: false, message: 'Payment order not found' })
    if (req.user!.role === 'CUSTOMER' && payment.appointment.customer.userId !== req.user!.id) {
      return res.status(403).json({ success: false, message: 'Access denied' })
    }
    if (!['CUSTOMER', 'ADMIN'].includes(req.user!.role)) return res.status(403).json({ success: false, message: 'Access denied' })
    if (payment.razorpayOrderId !== body.razorpayOrderId) return res.status(400).json({ success: false, message: 'Payment order does not match the appointment' })
    const expected = crypto.createHmac('sha256', secret).update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`).digest('hex')
    const providedSignature = Buffer.from(body.razorpaySignature)
    const expectedSignature = Buffer.from(expected)
    if (providedSignature.length !== expectedSignature.length || !crypto.timingSafeEqual(providedSignature, expectedSignature)) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature' })
    }
    await prisma.$transaction([
      prisma.payment.update({
        where: { appointmentId: body.appointmentId },
        data: { razorpayPaymentId: body.razorpayPaymentId, razorpaySignature: body.razorpaySignature, status: 'PAID' },
      }),
      prisma.appointment.update({ where: { id: body.appointmentId }, data: { status: 'CONFIRMED' } }),
    ])
    res.json({ success: true, message: 'Payment verified and appointment confirmed' })
  } catch (error) { next(error) }
})

router.get('/history', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const where = req.user!.role === 'CUSTOMER'
      ? { appointment: { customer: { userId: req.user!.id } } }
      : req.user!.role === 'STAFF'
        ? { appointment: { staff: { userId: req.user!.id } } }
        : {}
    res.json({ success: true, data: await prisma.payment.findMany({ where, include: { appointment: true }, orderBy: { createdAt: 'desc' } }) })
  } catch (error) { next(error) }
})

export default router
