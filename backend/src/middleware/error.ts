import { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    return res.status(422).json({ success: false, message: 'Validation failed', errors: error.flatten() })
  }
  console.error(error)
  res.status(500).json({ success: false, message: 'An unexpected error occurred' })
}
