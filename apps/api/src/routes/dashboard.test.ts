import assert from 'node:assert/strict'
import test from 'node:test'
import { dashboardQuerySchema } from './dashboard-schema.js'

test('accepts every supported dashboard language code', () => {
  for (const language_code of ['en', 'fr', 'de', 'es', 'ja', 'ko', 'ta', 'hi', 'zh', 'ar']) {
    assert.equal(dashboardQuerySchema.safeParse({ language_code }).success, true)
  }
})

test('rejects unsupported, missing, and non-string language codes', () => {
  for (const query of [
    { language_code: 'it' },
    {},
    { language_code: ['en'] },
    { language_code: '' },
  ]) {
    assert.equal(dashboardQuerySchema.safeParse(query).success, false)
  }
})
