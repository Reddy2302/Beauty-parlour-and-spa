import 'dotenv/config'
import { PrismaClient } from '@prisma/client/index'
import { PrismaPg } from '@prisma/adapter-pg'

const connectionString = process.env.DATABASE_URL
if (!connectionString?.startsWith('postgresql://') && !connectionString?.startsWith('postgres://')) {
  throw new Error('DATABASE_URL must be a PostgreSQL connection string. Configure it in backend/.env.')
}

const adapter = new PrismaPg({ connectionString })

export const prisma = new PrismaClient({ adapter })
