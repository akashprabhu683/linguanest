import type { NextFunction, Request, Response } from 'express'
import { supabase } from '../lib/supabase.js'

export type AuthenticatedRequest = Request & {
  userId?: string
  userEmail?: string
  accessToken?: string
}

export async function requireAuth(
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction,
) {
  const authorization = request.header('authorization')
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length).trim()
    : ''

  if (!token) {
    response.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' })
    return
  }

  try {
    const { data, error } = await supabase.auth.getUser(token)
    if (error || !data.user) {
      response.status(401).json({ error: 'Invalid or expired session', code: 'INVALID_SESSION' })
      return
    }

    request.userId = data.user.id
    request.userEmail = data.user.email
    request.accessToken = token
    next()
  } catch {
    response.status(503).json({ error: 'Authentication service temporarily unavailable', code: 'AUTH_UNAVAILABLE' })
  }
}
