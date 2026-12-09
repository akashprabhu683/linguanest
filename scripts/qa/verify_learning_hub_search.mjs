import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const helperUrl = pathToFileURL(path.join(root, 'apps/web/src/lib/curriculumSearch.ts')).href
const { curriculumSearchMatches, filterCurriculumLessons } = await import(helperUrl)
const component = await readFile(path.join(root, 'apps/web/src/components/LearningHub.tsx'), 'utf8')

const lessons = [
  { id: 'one', title: 'French Greetings', summary: 'Say hello and introduce yourself.' },
  { id: 'two', title: 'German Alphabet', summary: 'Letters and pronunciation basics.' },
  { id: 'three', title: 'Spanish Questions', summary: 'Build useful everyday questions.' },
]

assert.deepEqual(filterCurriculumLessons(lessons, ''), lessons, 'Blank search should preserve all lessons')
assert.deepEqual(filterCurriculumLessons(lessons, 'FRENCH').map(item => item.id), ['one'], 'Search should ignore letter case')
assert.deepEqual(filterCurriculumLessons(lessons, 'pronunciation').map(item => item.id), ['two'], 'Search should include lesson summaries')
assert.deepEqual(filterCurriculumLessons(lessons, 'not present'), [], 'Unmatched terms should return no lessons')
assert.equal(curriculumSearchMatches('grammar', ['Vocabulary', 'Basic grammar and sentences']), true)
assert.equal(curriculumSearchMatches('ＡＢＣ', ['ABC sounds']), true, 'Search should normalize compatibility characters')

assert.match(component, /Search learning path lessons and categories/)
assert.match(component, /filterCurriculumLessons/)
assert.match(component, /curriculumSearchMatches/)
assert.match(component, /searchResultsByCategory/)
assert.match(component, /searchResultCount === 1 \? 'lesson' : 'lessons'/)
assert.match(component, /No lessons found/)
assert.match(component, /Clear learning path search/)
assert.match(component, /Clear search/)
assert.match(component, /lessonSearch/)

console.log('LearningHub search parity: 15 filtering, normalization, category, and UI integration checks passed.')
