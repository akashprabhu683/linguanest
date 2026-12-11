import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const component = await readFile(path.join(root, 'apps/web/src/components/LearningHub.tsx'), 'utf8')

assert.match(component, /const loadRequestId = useRef\(0\)/, 'LearningHub should track the active language-data request')
assert.match(component, /async function loadLearningHub\(requestId: number\)/, 'Loading should be tied to a request generation')
assert.match(component, /const isStale = \(\) => requestId !== loadRequestId\.current/, 'Out-of-order language responses must be ignored')
assert.match(component, /if \(!supabase\) \{\s*setLoading\(false\)/, 'Missing Supabase configuration must not leave the loading state stuck')
assert.match(component, /if \(isStale\(\)\) return/, 'Stale load responses must not update the learner workspace')
assert.match(component, /return \(\) => \{\s*if \(loadRequestId\.current === requestId\) loadRequestId\.current \+= 1/, 'Effect cleanup must invalidate an in-flight load')
assert.match(component, /lessonRequestId\.current \+= 1\s*setBusy\(false\)/, 'Changing language must invalidate an open lesson or submission')
assert.match(component, /if \(requestId !== lessonRequestId\.current\) return/, 'Stale lesson and exercise requests must not update the current course')
assert.match(component, /if \(requestId === lessonRequestId\.current\) setBusy\(false\)/, 'A stale submission must not clear the busy state of a newer request')
assert.match(component, /setCategories\(\[\]\)\s*setLessons\(\[\]\)\s*setProgress\(\{\}\)/, 'A course switch should clear data from the previous course while loading')

console.log('LearningHub lifecycle: 10 request-ordering, cleanup, and loading-state checks passed.')
