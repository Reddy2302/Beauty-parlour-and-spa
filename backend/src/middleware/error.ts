import { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    return res.status(422).json({ success: false, message: 'Validation failed', errors: error.flatten() })
  }
  const errCode = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code?: unknown }).code) : ''
  const errName = error instanceof Error ? error.name : ''
  if (errName === 'PrismaClientInitializationError' || errCode === 'P1001' || errCode === 'P1002' || errCode === 'ECONNREFUSED') {
    console.error(error)
    return res.status(503).json({ success: false, message: 'Database service is currently unavailable. Please try again shortly.' })
  }
  console.error(error)
  res.status(500).json({ success: false, message: 'An unexpected error occurred' })
}
