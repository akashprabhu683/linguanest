import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  LESSON_ISSUE_TYPES,
  LESSON_ISSUE_STATUSES,
  validateLessonIssueDetails,
  normalizeLessonIssueContext,
  lessonIssueTypeLabel,
  lessonIssueStatusLabel,
} from '../../apps/web/src/lib/lessonIssueReporting.ts'

assert.equal(LESSON_ISSUE_TYPES.length, 5)
assert.equal(LESSON_ISSUE_STATUSES.length, 4)
assert.equal(validateLessonIssueDetails('Too short'), 'Describe the issue in at least 15 characters.')
assert.equal(validateLessonIssueDetails('  The translation does not match the example.  '), null)
assert.equal(validateLessonIssueDetails('x'.repeat(1201)), 'Keep the description under 1,200 characters.')
assert.equal(normalizeLessonIssueContext('  Exercise 2, option B  '), 'Exercise 2, option B')
assert.equal(normalizeLessonIssueContext('   '), null)
assert.equal(lessonIssueTypeLabel('broken_audio'), 'Broken or missing audio')
assert.equal(lessonIssueStatusLabel('reviewing'), 'Under review')

const migration = await readFile(new URL('../../supabase/migrations/20261209170000_lesson_issue_reporting.sql', import.meta.url), 'utf8')
assert.match(migration, /create table public\.lesson_issue_reports/i)
assert.match(migration, /enable row level security/i)
assert.match(migration, /lesson_issue_reports_select_owner_or_admin/i)
assert.match(migration, /lesson_issue_reports_insert_owner/i)
assert.match(migration, /lesson_issue_reports_update_admin/i)
assert.match(migration, /grant insert \(user_id, lesson_id, issue_type, details, context_text\)/i)
assert.match(migration, /grant update \(status, admin_response\)/i)
assert.match(migration, /revoke all privileges on public\.lesson_issue_reports from anon, authenticated/i)
assert.match(migration, /private\.prepare_lesson_issue_report/i)
assert.match(migration, /lesson_issue_reports_prepare/i)
assert.match(migration, /lesson_issue_reports_touch_updated_at/i)
assert.doesNotMatch(migration, /grant .* on public\.lesson_issue_reports to anon/i)

console.log('Lesson issue reporting: 10 helper and migration checks passed.')
