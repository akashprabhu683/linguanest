import { Router } from 'express'
import { requireAuth, type AuthenticatedRequest } from '../middleware/require-auth.js'

export const meRouter = Router()

meRouter.get('/', requireAuth, (request, response) => {
  const authenticatedRequest = request as AuthenticatedRequest

  response.status(200).json({
    user: {
      id: authenticatedRequest.userId,
      email: authenticatedRequest.userEmail,
    },
  })
})
