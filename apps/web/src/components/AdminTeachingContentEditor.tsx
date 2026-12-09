import type { TeachingSection, TeachingExample } from './LessonContentRenderer'

type Props = {
  sections: TeachingSection[]
  onChange: (sections: TeachingSection[]) => void
}

const blockTypes: { value: NonNullable<TeachingSection['type']>; label: string; description: string }[] = [
  { value: 'text', label: 'Explanation', description: 'Introduce a concept in clear language.' },
  { value: 'rule', label: 'Grammar rule', description: 'Highlight a rule learners should remember.' },
  { value: 'vocabulary', label: 'Vocabulary', description: 'Present words with meanings and pronunciation examples.' },
  { value: 'table', label: 'Reference table', description: 'Compare letters, forms, conjugations or patterns.' },
  { value: 'steps', label: 'Guided steps', description: 'Teach a process in a clear sequence.' },
  { value: 'callout', label: 'Learning note', description: 'Add a useful tip or cultural context.' },
  { value: 'mistake', label: 'Common mistake', description: 'Explain a frequent error and how to avoid it.' },
]

function examplesFor(section: TeachingSection): TeachingExample[] {
  return section.examples ?? []
}

export function AdminTeachingContentEditor({ sections, onChange }: Props) {
  function update(index: number, patch: Partial<TeachingSection>) {
    onChange(sections.map((section, itemIndex) => itemIndex === index ? { ...section, ...patch } : section))
  }

  function remove(index: number) {
    onChange(sections.filter((_, itemIndex) => itemIndex !== index))
  }

  function add(type: TeachingSection['type'] = 'text') {
    onChange([...sections, { type, heading: '', body: '', ...(type === 'table' ? { columns: [''], rows: [['', '']] } : {}), ...(type === 'steps' ? { items: [''] } : {}) }])
  }

  return (
    <div className="space-y-4">
      {sections.map((section, index) => {
        const type = section.type ?? 'text'
        const examples = examplesFor(section)
        return (
          <article key={index} className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#834DFB]">Teaching block {index + 1}</p><h4 className="mt-1 font-bold text-[#1E1B4B]">{blockTypes.find((item) => item.value === type)?.label ?? 'Explanation'}</h4></div>
              <button type="button" onClick={() => remove(index)} className="border border-[#1E1B4B] bg-white px-3 py-1.5 text-xs font-bold text-[#1E1B4B] hover:bg-[#FEE2E2]">Remove block</button>
            </div>
            <label className="mt-4 block text-xs font-bold text-[#1E1B4B]">Block type
              <select value={type} onChange={(event) => update(index, { type: event.target.value as TeachingSection['type'] })} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-2.5 text-sm">
                {blockTypes.map((item) => <option key={item.value} value={item.value}>{item.label} — {item.description}</option>)}
              </select>
            </label>
            <label className="mt-3 block text-xs font-bold text-[#1E1B4B]">Heading
              <input value={section.heading} onChange={(event) => update(index, { heading: event.target.value })} placeholder="e.g. The five vowel sounds" className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-2.5 text-sm" />
            </label>
            <label className="mt-3 block text-xs font-bold text-[#1E1B4B]">Explanation
              <textarea value={section.body ?? ''} onChange={(event) => update(index, { body: event.target.value })} rows={3} placeholder="Explain the concept. Keep the wording clear and appropriate for this language and level." className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 text-sm leading-6" />
            </label>
            {(type === 'callout' || type === 'mistake' || type === 'rule') && <label className="mt-3 block text-xs font-bold text-[#1E1B4B]">Key note
              <textarea value={section.note ?? ''} onChange={(event) => update(index, { note: event.target.value })} rows={2} placeholder="A short takeaway, warning or reminder." className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 text-sm" />
            </label>}
            {(type === 'vocabulary' || type === 'text' || type === 'rule') && <div className="mt-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold text-[#1E1B4B]">Examples and translations</p><button type="button" onClick={() => update(index, { examples: [...examples, { target: '', translation: '' }] })} className="border border-[#1E1B4B] bg-white px-3 py-1.5 text-xs font-bold">Add example</button></div>
              {examples.map((example, exampleIndex) => {
                const target = typeof example === 'string' ? example : example.target
                const translation = typeof example === 'string' ? '' : example.translation
                return <div key={exampleIndex} className="grid gap-2 border border-[#D4CCF7] bg-white p-3 sm:grid-cols-2">
                  <label className="text-xs font-bold text-[#1E1B4B]">Target language<input value={target} onChange={(event) => update(index, { examples: examples.map((item, i) => i === exampleIndex ? { target: event.target.value, translation } : typeof item === 'string' ? { target: item, translation: '' } : item) })} className="mt-1 w-full border border-[#D4CCF7] p-2 text-sm font-normal" /></label>
                  <label className="text-xs font-bold text-[#1E1B4B]">Meaning / translation<input value={translation} onChange={(event) => update(index, { examples: examples.map((item, i) => i === exampleIndex ? { target, translation: event.target.value } : typeof item === 'string' ? { target: item, translation: '' } : item) })} className="mt-1 w-full border border-[#D4CCF7] p-2 text-sm font-normal" /></label>
                  <button type="button" onClick={() => update(index, { examples: examples.filter((_, i) => i !== exampleIndex) })} className="justify-self-start text-xs font-bold text-[#B91C1C] underline">Remove example</button>
                </div>
              })}
            </div>}
            {type === 'table' && <div className="mt-4 space-y-3">
              <label className="block text-xs font-bold text-[#1E1B4B]">Column headings, separated by commas<input value={(section.columns ?? []).join(', ')} onChange={(event) => update(index, { columns: event.target.value.split(',').map((value) => value.trim()) })} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-2.5 text-sm font-normal" placeholder="Letter, Sound, Example" /></label>
              <label className="block text-xs font-bold text-[#1E1B4B]">Table rows — one row per line, use | between cells<textarea value={(section.rows ?? []).map((row) => row.join(' | ')).join('\n')} onChange={(event) => update(index, { rows: event.target.value.split('\n').map((line) => line.split('|').map((cell) => cell.trim())) })} rows={4} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 font-mono text-xs" placeholder={'A | ah | apple\nE | eh | egg'} /></label>
            </div>}
            {type === 'steps' && <label className="mt-4 block text-xs font-bold text-[#1E1B4B]">Steps — one per line<textarea value={(section.items ?? []).map((item) => typeof item === 'string' ? item : item.title).join('\n')} onChange={(event) => update(index, { items: event.target.value.split('\n') })} rows={4} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 text-sm" placeholder={'Identify the subject\nChoose the verb\nAdd the object'} /></label>}
          </article>
        )
      })}
      <div className="flex flex-wrap gap-2">
        {blockTypes.map((item) => <button key={item.value} type="button" onClick={() => add(item.value)} className="border-2 border-[#1E1B4B] bg-white px-3 py-2 text-xs font-extrabold text-[#1E1B4B] hover:bg-[#F0E100]">+ {item.label}</button>)}
      </div>
      <p className="text-xs leading-5 text-[#4C477A]">Existing lesson sections remain readable. New blocks are stored in the same lesson content field; no learner progress or answer-key data is changed.</p>
    </div>
  )
}
