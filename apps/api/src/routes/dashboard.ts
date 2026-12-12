import { Router } from 'express'
import { z } from 'zod'
import { createUserSupabaseClient } from '../lib/supabase.js'
import { requireAuth, type AuthenticatedRequest } from '../middleware/require-auth.js'

export const dashboardRouter = Router()

export const dashboardQuerySchema = z.object({
  language_code: z.enum(['en', 'fr', 'de', 'es', 'ja', 'ko', 'ta', 'hi', 'zh', 'ar']),
})

dashboardRouter.get('/overview', requireAuth, async (request, response) => {
  const parsed = dashboardQuerySchema.safeParse(request.query)
  if (!parsed.success) {
    response.status(400).json({
      error: 'A supported language_code query parameter is required.',
      code: 'INVALID_QUERY',
      details: parsed.error.flatten().fieldErrors,
    })
    return
  }

  const authenticatedRequest = request as AuthenticatedRequest
  if (!authenticatedRequest.accessToken) {
    response.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' })
    return
  }

  try {
    const userSupabase = createUserSupabaseClient(authenticatedRequest.accessToken)
    const { data, error } = await userSupabase.rpc('get_dashboard_overview', {
      p_language_code: parsed.data.language_code,
    })

    if (error) {
      const status = error.code === '42501' ? 403 : error.code === '22023' ? 400 : 502
      response.status(status).json({
        error: status === 403
          ? 'You do not have access to this learning language.'
          : status === 400
            ? 'The dashboard request is invalid.'
            : 'The learning summary is temporarily unavailable.',
        code: error.code ?? 'DASHBOARD_QUERY_FAILED',
      })
      return
    }

    response.status(200).json({ data })
  } catch {
    response.status(502).json({ error: 'The learning summary is temporarily unavailable.', code: 'DASHBOARD_UNAVAILABLE' })
  }
})
