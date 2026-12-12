import type { ErrorRequestHandler } from 'express'

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  const status = typeof error?.status === 'number' && error.status >= 400 && error.status < 600
    ? error.status
    : 500

  if (status >= 500) {
    response.status(500).json({ error: 'An unexpected server error occurred.', code: 'INTERNAL_ERROR' })
    return
  }

  response.status(status).json({ error: 'The request could not be completed.', code: 'REQUEST_ERROR' })
}
