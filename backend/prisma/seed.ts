import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { PrismaClient } from '@prisma/client/index'
import { PrismaPg } from '@prisma/adapter-pg'

const connectionString = process.env.DATABASE_URL
if (!connectionString?.startsWith('postgresql://') && !connectionString?.startsWith('postgres://')) {
  throw new Error('DATABASE_URL must be a PostgreSQL connection string. Configure it in backend/.env.')
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  const adminSeedPassword = process.env.ADMIN_SEED_PASSWORD
  if (!adminSeedPassword || adminSeedPassword.length < 12) {
    throw new Error('Set ADMIN_SEED_PASSWORD to at least 12 characters in backend/.env before running the seed.')
  }

  const [customerRole, staffRole, adminRole] = await Promise.all([
    prisma.role.upsert({ where: { name: 'CUSTOMER' }, update: {}, create: { name: 'CUSTOMER' } }),
    prisma.role.upsert({ where: { name: 'STAFF' }, update: {}, create: { name: 'STAFF' } }),
    prisma.role.upsert({ where: { name: 'ADMIN' }, update: {}, create: { name: 'ADMIN' } }),
  ])

  const adminPasswordHash = await bcrypt.hash(adminSeedPassword, 12)
  await prisma.user.upsert({
    where: { email: 'admin@luxespa.local' },
    update: {
      passwordHash: adminPasswordHash,
      roleId: adminRole.id,
      isActive: true,
    },
    create: {
      email: 'admin@luxespa.local',
      passwordHash: adminPasswordHash,
      roleId: adminRole.id,
      isActive: true,
    },
  })

  const demoStaff = [
    { fullName: 'Demo: Ananya Rao', email: 'ananya.demo@example.invalid', specialization: 'Senior Spa Therapist' },
    { fullName: 'Demo: Meera Nair', email: 'meera.demo@example.invalid', specialization: 'Hair Stylist' },
    { fullName: 'Demo: Kavya Iyer', email: 'kavya.demo@example.invalid', specialization: 'Skin & Facial Specialist' },
  ]
  for (const member of demoStaff) {
    const user = await prisma.user.upsert({
      where: { email: member.email },
      update: { roleId: staffRole.id, isActive: true },
      create: {
        email: member.email,
        passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 12),
        roleId: staffRole.id,
      },
    })
    await prisma.staffProfile.upsert({
      where: { userId: user.id },
      update: { fullName: member.fullName, specialization: member.specialization, bio: 'Sample profile for the admin dashboard.', isActive: true },
      create: { userId: user.id, fullName: member.fullName, specialization: member.specialization, bio: 'Sample profile for the admin dashboard.' },
    })
  }

  const categoryNames = ['Hair', 'Skin', 'Makeup', 'Nails', 'Spa']
  for (const name of categoryNames) {
    await prisma.serviceCategory.upsert({ where: { name }, update: {}, create: { name } })
  }

  const services = [
    ['Hair', 'Signature Haircut', 'Precision styling tailored to your face and lifestyle.', 60, 1499, 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=900&q=85', false],
    ['Skin', 'Gold Radiance Facial', 'A luminous facial ritual with restorative gold serums.', 75, 2499, 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=85', false],
    ['Makeup', 'Royal Bridal Makeup', 'Long-lasting, camera-ready luxury makeup artistry.', 180, 12999, 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=900&q=85', false],
    ['Spa', 'Rose Quartz Spa', 'Deep relaxation with aromatic oils and gentle therapy.', 90, 3999, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85', false],
    ['Nails', 'Bespoke Nail Art', 'Detailed nail artistry finished with premium gel polish.', 75, 1999, 'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=85', false],
    ['Hair', 'Keratin Ritual', 'Advanced smoothing for effortless, glossy hair.', 150, 6999, 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=85', false],
    ['Spa', 'Thai Yoga Massage', 'Guided bodywork blending assisted stretches, pressure-point work, and mindful movement to ease tension and support flexibility.', 90, 3999, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85', true],
    ['Spa', 'Swedish Massage', 'A classic relaxation massage using smooth flowing strokes and gentle pressure to encourage calm and circulation.', 60, 2999, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85', true],
    ['Spa', 'Balinese Massage', 'A restorative full-body massage combining rhythmic pressure, gentle stretches, and soothing oil techniques.', 90, 3999, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85', true],
    ['Spa', 'Scrub-Combo', 'A body polish paired with a relaxing massage to exfoliate dry skin and leave skin feeling soft and refreshed.', 90, 3499, 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=85', true],
    ['Spa', 'Candle Therapy', 'A calming massage using warm aromatic oils to soothe tired muscles and create a relaxing, comforting ritual.', 75, 4499, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85', true],
    ['Spa', 'Turkish Arabian Hammam', 'A steam-inspired cleansing ritual with exfoliation and warm water treatments to leave skin feeling refreshed and renewed.', 90, 4999, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85', true],
  ] as const

  for (const [categoryName, name, description, durationMinutes, price, imageUrl, isSamplePrice] of services) {
    const category = await prisma.serviceCategory.findUniqueOrThrow({ where: { name: categoryName } })
    await prisma.service.upsert({
      where: { categoryId_name: { categoryId: category.id, name } },
      update: { description, durationMinutes, price, imageUrl, isSamplePrice },
      create: { categoryId: category.id, name, description, durationMinutes, price, imageUrl, isSamplePrice },
    })
  }

  const servicePackages = [
    {
      slug: 'makeup-glow',
      name: 'Makeup & Glow',
      description: 'Royal Bridal Makeup paired with a Gold Radiance Facial for a polished, luminous look.',
      discountPercent: 10,
      serviceNames: ['Royal Bridal Makeup', 'Gold Radiance Facial'],
    },
    {
      slug: 'bridal-glow',
      name: 'Bridal Glow',
      description: 'A complete beauty moment with bridal makeup, a radiance facial, and bespoke nail art.',
      discountPercent: 12,
      serviceNames: ['Royal Bridal Makeup', 'Gold Radiance Facial', 'Bespoke Nail Art'],
    },
    {
      slug: 'complete-bride',
      name: 'The Complete Bride',
      description: 'Bridal makeup, radiant skin, smooth hair, and detailed nail artistry in one package.',
      discountPercent: 15,
      serviceNames: ['Royal Bridal Makeup', 'Gold Radiance Facial', 'Keratin Ritual', 'Bespoke Nail Art'],
    },
  ]
  for (const servicePackage of servicePackages) {
    const includedServices = await prisma.service.findMany({ where: { name: { in: servicePackage.serviceNames }, isActive: true } })
    if (includedServices.length !== servicePackage.serviceNames.length) {
      throw new Error(`Could not find every service for the ${servicePackage.name} package`)
    }
    const packageServices = includedServices.map(service => ({ serviceId: service.id }))
    await prisma.servicePackage.upsert({
      where: { slug: servicePackage.slug },
      update: {
        name: servicePackage.name,
        description: servicePackage.description,
        discountPercent: servicePackage.discountPercent,
        imageUrl: includedServices.find(service => service.name === 'Royal Bridal Makeup')?.imageUrl,
        isActive: true,
        services: { deleteMany: {}, create: packageServices },
      },
      create: {
        slug: servicePackage.slug,
        name: servicePackage.name,
        description: servicePackage.description,
        discountPercent: servicePackage.discountPercent,
        imageUrl: includedServices.find(service => service.name === 'Royal Bridal Makeup')?.imageUrl,
        services: { create: packageServices },
      },
    })
  }

  for (const [name, price, validityDays, discountPercent, benefits] of [
    ['Silver', 2999, 90, 10, ['10% treatment savings', 'Birthday service upgrade']],
    ['Gold', 5999, 180, 15, ['15% treatment savings', 'Priority appointments', 'Monthly spa credit']],
    ['Platinum', 11999, 365, 20, ['20% treatment savings', 'Priority appointments', 'Guest privileges']],
  ] as const) {
    const benefitsJson = JSON.stringify(benefits)
    await prisma.membership.upsert({ where: { name }, update: { price, validityDays, discountPercent, benefits: benefitsJson }, create: { name, price, validityDays, discountPercent, benefits: benefitsJson } })
  }

  const now = new Date()
  const offerEnd = new Date(now)
  offerEnd.setDate(offerEnd.getDate() + 365)
  for (const offer of [
    { code: 'GLOW10', title: 'A little glow, on us', description: 'Enjoy 10% off any Luxe service.', discountPercent: 10, maxDiscount: 1000 },
    { code: 'WELLNESS15', title: 'Your moment to reset', description: 'Take 15% off any service and make room for me-time.', discountPercent: 15, maxDiscount: 1500 },
    { code: 'SPA20', title: 'A Luxe treat', description: 'Enjoy 20% off the experience you choose.', discountPercent: 20, maxDiscount: 2000 },
  ]) {
    await prisma.coupon.upsert({
      where: { code: offer.code },
      update: {
        title: offer.title,
        description: offer.description,
        discountPercent: offer.discountPercent,
        maxDiscount: offer.maxDiscount,
        validFrom: now,
        validUntil: offerEnd,
        isActive: true,
      },
      create: {
        ...offer,
        validFrom: now,
        validUntil: offerEnd,
        usageLimit: 500,
      },
    })
  }

  await prisma.businessSetting.upsert({
    where: { id: 'main' },
    update: {},
    create: { id: 'main', salonName: 'LUXE BEAUTY & SPA', phone: '+91 00000 00000', email: 'hello@luxespa.local', address: '123 Sample Road, Bengaluru, Karnataka 560001 (demo)', timezone: 'Asia/Kolkata' },
  })

  console.log('Seed completed. Roles, sample staff profiles, and services are ready.')
  console.log('The development admin password is configured locally via ADMIN_SEED_PASSWORD.')
}

main().finally(() => prisma.$disconnect())
