import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const component = await readFile(new URL('../../apps/web/src/components/LearnerFeedbackCenter.tsx', import.meta.url), 'utf8')
const workspace = await readFile(new URL('../../apps/web/src/components/LearnerWorkspace.tsx', import.meta.url), 'utf8')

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

// Learner reports now live on their own dedicated workspace page rather than
// in the legacy App.tsx sidebar. Keep the route and component wiring covered.
assert.match(workspace, /import \{ LearnerFeedbackCenter \} from '\.\/LearnerFeedbackCenter'/)
assert.match(workspace, /\{ id: 'reports', title: 'Feedback & reports'/)
assert.match(workspace, /page === 'reports' && <LearnerFeedbackCenter \/>/)

console.log('Learner feedback center: privacy, filtering, status, and dedicated-page integration checks passed.')
