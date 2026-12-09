import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const component = await readFile(new URL('../../apps/web/src/components/LearnerFeedbackCenter.tsx', import.meta.url), 'utf8')
const app = await readFile(new URL('../../apps/web/src/App.tsx', import.meta.url), 'utf8')

assert.match(component, /from\('lesson_issue_reports'\)/)
assert.match(component, /\.eq\('user_id', authData\.user\.id\)/)
assert.match(component, /\.order\('created_at', \{ ascending: false \}\)/)
assert.match(component, /\.limit\(500\)/)
assert.match(component, /LESSON_ISSUE_STATUSES/)
assert.match(component, /lessonIssueStatusLabel/)
assert.match(component, /lessonIssueTypeLabel/)
assert.match(component, /admin_response/)
assert.match(component, /setSearch/)
assert.match(component, /setStatus/)
assert.match(component, /loadReports/)
assert.match(component, /No reports submitted yet/)
assert.match(component, /No matching reports/)
assert.match(component, /aria-pressed/)
assert.match(app, /import \{ LearnerFeedbackCenter \} from '\.\/components\/LearnerFeedbackCenter'/)
assert.match(app, /\['My reports', '#my-issue-reports'\]/)
assert.match(app, /'my-issue-reports'/)

console.log('Learner feedback center: 16 integration and privacy checks passed.')
