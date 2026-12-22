import { Router } from 'express'
import { prisma } from '../config/prisma.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()
router.use(authenticate, authorize('ADMIN'))

router.get('/dashboard', async (_req, res, next) => {
  try {
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    const [revenue, customers, appointments, today, pending, completed, cancelled, activeStaff] = await Promise.all([
      prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'PAID' } }),
      prisma.customerProfile.count(),
      prisma.appointment.count(),
      prisma.appointment.count({ where: { appointmentAt: { gte: startOfDay } } }),
      prisma.appointment.count({ where: { status: 'PENDING' } }),
      prisma.appointment.count({ where: { status: 'COMPLETED' } }),
      prisma.appointment.count({ where: { status: 'CANCELLED' } }),
      prisma.staffProfile.count({ where: { isActive: true } }),
    ])
    res.json({
      success: true,
      data: {
        totalRevenue: Number(revenue._sum.amount ?? 0), totalCustomers: customers, totalAppointments: appointments,
        todayBookings: today, pendingBookings: pending, completedAppointments: completed,
        cancelledAppointments: cancelled, activeStaff,
      },
    })
  } catch (error) { next(error) }
})

router.get('/customers', async (_req, res, next) => {
  try { res.json({ success: true, data: await prisma.customerProfile.findMany({ include: { user: { select: { email: true, phone: true, isActive: true } } }, orderBy: { id: 'desc' } }) }) }
  catch (error) { next(error) }
})

router.get('/reports', async (_req, res, next) => {
  try {
    const now = new Date()
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)
    const weekStart = new Date(now)
    weekStart.setHours(0, 0, 0, 0)
    weekStart.setDate(weekStart.getDate() - 6)
    const [payments, appointments, customers, popularity, appointmentStatuses, staff] = await Promise.all([
      prisma.payment.findMany({
        where: { status: 'PAID', createdAt: { gte: sixMonthsAgo } },
        select: { amount: true, createdAt: true },
      }),
      prisma.appointment.findMany({
        where: { appointmentAt: { gte: weekStart }, status: { not: 'CANCELLED' } },
        select: { appointmentAt: true },
      }),
      prisma.user.findMany({
        where: { role: { name: 'CUSTOMER' }, createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true },
      }),
      prisma.appointmentService.groupBy({
        by: ['serviceId'],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 6,
      }),
      prisma.appointment.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      prisma.staffProfile.findMany({
        where: { isActive: true },
        select: { id: true, fullName: true, appointments: { where: { status: 'COMPLETED', appointmentAt: { gte: sixMonthsAgo } }, select: { id: true } } },
      }),
    ])

    const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const monthLabels = Array.from({ length: 6 }, (_value, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
      return { key: monthKey(date), label: date.toLocaleDateString('en-IN', { month: 'short' }) }
    })
    const revenueByMonth = new Map(monthLabels.map(month => [month.key, 0]))
    for (const payment of payments) {
      const key = monthKey(payment.createdAt)
      revenueByMonth.set(key, (revenueByMonth.get(key) ?? 0) + Number(payment.amount))
    }

    const dayLabels = Array.from({ length: 7 }, (_value, index) => {
      const date = new Date(weekStart)
      date.setDate(weekStart.getDate() + index)
      return { key: date.toDateString(), label: date.toLocaleDateString('en-IN', { weekday: 'short' }), date }
    })
    const appointmentsByDay = new Map(dayLabels.map(day => [day.key, 0]))
    for (const appointment of appointments) {
      const key = appointment.appointmentAt.toDateString()
      appointmentsByDay.set(key, (appointmentsByDay.get(key) ?? 0) + 1)
    }

    const customersByMonth = new Map(monthLabels.map(month => [month.key, 0]))
    for (const customer of customers) {
      const key = monthKey(customer.createdAt)
      customersByMonth.set(key, (customersByMonth.get(key) ?? 0) + 1)
    }

    const serviceIds = popularity.map(item => item.serviceId)
    const services = await prisma.service.findMany({ where: { id: { in: serviceIds } }, select: { id: true, name: true } })
    const serviceNames = new Map(services.map(service => [service.id, service.name]))
    const staffPerformance = staff.map(person => ({ name: person.fullName, completedAppointments: person.appointments.length }))

    res.json({
      success: true,
      data: {
        monthlyRevenue: monthLabels.map(month => ({ label: month.label, value: revenueByMonth.get(month.key) ?? 0 })),
        weeklyAppointments: dayLabels.map(day => ({ label: day.label, value: appointmentsByDay.get(day.key) ?? 0 })),
        customerGrowth: monthLabels.map(month => ({ label: month.label, value: customersByMonth.get(month.key) ?? 0 })),
        popularServices: popularity.map(item => ({ label: serviceNames.get(item.serviceId) ?? 'Unavailable service', value: item._sum.quantity ?? 0 })),
        appointmentStatuses: appointmentStatuses.map(item => ({
          label: item.status.replace('_', ' ').toLowerCase().replace(/\b\w/g, character => character.toUpperCase()),
          value: item._count._all,
        })),
        staffPerformance,
      },
    })
  } catch (error) { next(error) }
})

router.get('/revenue', async (_req, res, next) => {
  try { res.json({ success: true, data: await prisma.payment.findMany({ where: { status: 'PAID' }, select: { amount: true, createdAt: true }, orderBy: { createdAt: 'asc' } }) }) }
  catch (error) { next(error) }
})

export default router
