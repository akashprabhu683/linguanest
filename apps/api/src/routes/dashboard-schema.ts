import { z } from 'zod'

export const dashboardQuerySchema = z.object({
  language_code: z.enum(['en', 'fr', 'de', 'es', 'ja', 'ko', 'ta', 'hi', 'zh', 'ar']),
})
