import fs from 'node:fs'

const sql = fs.readFileSync('supabase/migrations/20261130070941_foundations_all_languages.sql', 'utf8')

// Parse modules
const moduleRegex = /\(\$v\$([a-z]{2})\$v\$,'foundations',\$v\$([^\$]+)\$v\$,\$v\$([^\$]+)\$v\$,\$v\$([^\$]+)\$v\$,[\s\S]*?,(\d),'available'\)/g
const modules = []
let m
while ((m = moduleRegex.exec(sql)) !== null) {
  modules.push({
    lang: m[1],
    code: m[2],
    title: m[3],
    desc: m[4],
    order: Number(m[5]),
  })
}

// Parse lessons
const lessonRegex = /\(\$v\$([a-z]{2})\$v\$,\$v\$([^\$]+)\$v\$,\$v\$([^\$]+)\$v\$,'beginner',\$v\$([^\$]+)\$v\$,\$v\$([^\$]+)\$v\$,\d+,\d+,true,\$j\$([\s\S]*?)\$j\$::jsonb\)/g
const lessons = []
while ((m = lessonRegex.exec(sql)) !== null) {
  lessons.push({
    lang: m[1],
    cat: m[2],
    slug: m[3],
    title: m[4],
    summary: m[5],
    content: JSON.parse(m[6]),
  })
}

// Parse exercises
const exRegex = /\(\$v\$([^\$]+)\$v\$,(\d),\$v\$([^\$]+)\$v\$,\$v\$([^\$]+)\$v\$,\$j\$([\s\S]*?)\$j\$::jsonb,\$j\$([\s\S]*?)\$j\$::jsonb,\$v\$([^\$]+)\$v\$,\$v\$([^\$]+)\$v\$\)/g
const exercises = []
while ((m = exRegex.exec(sql)) !== null) {
  exercises.push({
    slug: m[1],
    pos: Number(m[2]),
    type: m[3],
    prompt: m[4],
    options: JSON.parse(m[5]),
    answer: JSON.parse(m[6]),
    explanation: m[7],
    hint: m[8],
  })
}

console.log(`Parsed ${modules.length} modules, ${lessons.length} lessons, ${exercises.length} exercises.`)

const languages = ['fr', 'de', 'es', 'ja', 'ko', 'ta', 'hi', 'zh', 'ar']
const langNames = {
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  ja: 'Japanese',
  ko: 'Korean',
  ta: 'Tamil',
  hi: 'Hindi',
  zh: 'Chinese',
  ar: 'Arabic',
}

for (const lang of languages) {
  console.log(`\n======================================================`)
  console.log(`LANGUAGE: ${langNames[lang]} (${lang.toUpperCase()})`)
  console.log(`======================================================`)

  const langModules = modules.filter(m => m.lang === lang).sort((a, b) => a.order - b.order)
  console.log(`Modules count: ${langModules.length}`)

  for (const mod of langModules) {
    const modLesson = lessons.find(l => l.lang === lang && (l.slug.includes(mod.code.replace(`${lang}-foundation-`, '')) || l.slug === `${mod.code}-lesson`))
    if (!modLesson) {
      console.log(`  [ERROR] Module ${mod.code} has no matching lesson!`)
      continue
    }
    console.log(`\n  Module ${mod.order}: ${mod.title} (${mod.code})`)
    console.log(`  Lesson: ${modLesson.title} (${modLesson.slug})`)

    const exs = exercises.filter(e => e.slug === modLesson.slug).sort((a, b) => a.pos - b.pos)
    console.log(`  Exercises count: ${exs.length}`)

    for (const ex of exs) {
      console.log(`    Exercise ${ex.pos} [${ex.type}]:`)
      console.log(`      Prompt: ${ex.prompt}`)
      if (ex.options.length) console.log(`      Options: ${JSON.stringify(ex.options)}`)
      console.log(`      Answer: ${JSON.stringify(ex.answer)}`)
      console.log(`      Hint: ${ex.hint}`)
      console.log(`      Explanation: ${ex.explanation}`)

      // Verification checks:
      if (ex.type === 'multiple_choice' || ex.type === 'listening') {
        if (!ex.options.includes(ex.answer)) {
          console.log(`      [ERROR] Option list does NOT include expected answer ${ex.answer}!`)
        }
      }
      if (ex.type === 'fill_blank') {
        // Check if prompt makes sense with the answer
        if (ex.prompt.toLowerCase().includes('hello') && ex.answer !== 'bonjour' && ex.answer !== 'hola' && ex.answer !== 'hallo' && ex.answer !== '你好') {
          console.log(`      [WARNING] Prompt asks for 'Hello' but answer is '${ex.answer}'!`)
        }
        if (ex.prompt.toLowerCase().includes('thank you') && ex.answer !== 'merci' && ex.answer !== 'danke' && ex.answer !== 'gracias' && ex.answer !== '谢谢' && ex.answer !== 'شكرًا' && ex.answer !== 'நன்றி') {
          console.log(`      [WARNING] Prompt asks for 'Thank you' but answer is '${ex.answer}'!`)
        }
      }
    }
  }
}
