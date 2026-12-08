import { useEffect, useState } from 'react'
import { FloppyDiskIcon as FloppyDisk, PlusIcon as Plus, TrashIcon as Trash, ArrowsClockwiseIcon as ArrowsClockwise } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type Word = {
  id?: string; language_code: string; category_code: string; level: string; term: string; translation: string
  pronunciation: string; part_of_speech: string; example_target: string; example_translation: string
  sort_order: number; is_published: boolean
}
const emptyWord = (): Word => ({ language_code:'en',category_code:'vocabulary',level:'beginner',term:'',translation:'',pronunciation:'',part_of_speech:'',example_target:'',example_translation:'',sort_order:1,is_published:false })

export function AdminVocabulary() {
  const { showError } = useToast()
  const [words,setWords] = useState<Word[]>([])
  const [languages,setLanguages] = useState<{code:string;name:string}[]>([])
  const [categories,setCategories] = useState<{code:string;name:string}[]>([])
  const [draft,setDraft] = useState<Word|null>(null)
  const [loading,setLoading] = useState(true)
  const [saving,setSaving] = useState(false)
  const [filterLanguage,setFilterLanguage] = useState('all')
  const [filterLevel,setFilterLevel] = useState('all')
  const [errors,setErrors] = useState<Record<string,string>>({})

  async function load() {
    if (!supabase) return
    setLoading(true)
    const [wordResult,languageResult,categoryResult] = await Promise.all([
      supabase.rpc('admin_list_vocabulary'),
      supabase.from('languages').select('code,name').order('sort_order'),
      supabase.from('learning_categories').select('code,name').order('sort_order'),
    ])
    if(wordResult.error) showError('We could not load vocabulary. Refresh and try again.')
    else setWords((wordResult.data ?? []) as Word[])
    if(languageResult.error) showError('We could not load languages.')
    else setLanguages(languageResult.data ?? [])
    if(categoryResult.error) showError('We could not load categories.')
    else setCategories(categoryResult.data ?? [])
    setLoading(false)
  }
  useEffect(()=>{void load()},[])

  function update<K extends keyof Word>(key:K,value:Word[K]) {
    setDraft(current=>current?{...current,[key]:value}:current)
    setErrors(current=>{const next={...current};delete next[key];return next})
  }

  async function save() {
    if(!supabase||!draft)return
    const required: (keyof Word)[]=['term','translation','example_target','example_translation']
    const nextErrors:Record<string,string>={}
    for(const key of required) if(!String(draft[key]).trim()) nextErrors[key]='This field is required.'
    setErrors(nextErrors)
    if(Object.keys(nextErrors).length){showError('Complete the highlighted vocabulary fields.','vocabulary-editor','Vocabulary editor');return}
    setSaving(true)
    const {error}=await supabase.rpc('admin_save_vocabulary',{p_payload:draft})
    if(error) showError(error.code==='23505'?'This word already exists for this language and level. Choose a different word.':'We could not save this vocabulary item. Check the fields and try again.','vocabulary-editor','Vocabulary editor')
    else { await load(); setDraft(null) }
    setSaving(false)
  }

  async function remove(word:Word) {
    if(!supabase||!word.id)return
    if(!window.confirm('Delete this vocabulary item? This cannot be undone.')) return
    const {error}=await supabase.rpc('admin_delete_vocabulary',{p_vocabulary_item_id:word.id})
    if(error) showError(/learner progress/i.test(error.message)?'Learners have already reviewed this word. Unpublish it instead to preserve their progress.':'We could not delete this vocabulary item.')
    else await load()
  }

  const visible=words.filter(word=>(filterLanguage==='all'||word.language_code===filterLanguage)&&(filterLevel==='all'||word.level===filterLevel))
  return <section className="border-2 border-[#1E1B4B] bg-white p-5 sm:p-7 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4CCF7] pb-4"><div><h2 className="font-display text-xl font-semibold text-[#1E1B4B]">Vocabulary library</h2><p className="text-sm text-[#4C477A]">Manage words, meanings, pronunciation and example sentences.</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="border-2 border-[#1E1B4B] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF]"><ArrowsClockwise size={15} className="mr-1 inline"/>Refresh</button><button onClick={()=>{setDraft(emptyWord());setErrors({})}} className="ln-primary-action px-4 py-2 text-xs font-extrabold uppercase tracking-wider"><Plus size={15} className="mr-1 inline"/>New word</button></div></div>
    {draft ? <div id="vocabulary-editor" className="space-y-4 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-5">
      <div className="flex items-center justify-between"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">{draft.id?'Edit vocabulary':'Add vocabulary'}</h3><button onClick={()=>setDraft(null)} className="text-sm font-bold text-[#834DFB] hover:underline">Cancel</button></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-bold text-[#1E1B4B]">Language<select value={draft.language_code} onChange={e=>update('language_code',e.target.value)} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 font-semibold">{languages.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</select></label>
        <label className="text-sm font-bold text-[#1E1B4B]">Category<select value={draft.category_code} onChange={e=>update('category_code',e.target.value)} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 font-semibold">{categories.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
        <label className="text-sm font-bold text-[#1E1B4B]">Level<select value={draft.level} onChange={e=>update('level',e.target.value)} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 font-semibold">{['beginner','elementary','intermediate','advanced'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="text-sm font-bold text-[#1E1B4B]">Display order<input type="number" min={1} value={draft.sort_order} onChange={e=>update('sort_order',Number(e.target.value))} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3"/></label>
        {(['term','translation','pronunciation','part_of_speech','example_target','example_translation'] as const).map(key=><label key={key} className="text-sm font-bold capitalize text-[#1E1B4B]">{key.replaceAll('_',' ')}<input value={draft[key]} onChange={e=>update(key,e.target.value)} aria-invalid={!!errors[key]} className={`mt-1 w-full border-2 bg-white p-3 font-normal ${errors[key]?'border-[#DC2626]':'border-[#1E1B4B]'}`}/>{errors[key]&&<span className="mt-1 block text-xs text-[#991B1B]">{errors[key]}</span>}</label>)}
      </div>
      <label className="flex items-center gap-2 text-sm font-bold text-[#1E1B4B]"><input type="checkbox" checked={draft.is_published} onChange={e=>update('is_published',e.target.checked)} className="size-4 accent-[#834DFB]"/> Publish for learners</label>
      <button disabled={saving} onClick={()=>void save()} className="ln-primary-action px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"><FloppyDisk size={17} className="mr-2 inline"/>{saving?'Saving…':'Save vocabulary'}</button>
    </div> : <>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-bold text-[#1E1B4B]">Language<select value={filterLanguage} onChange={e=>setFilterLanguage(e.target.value)} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 font-semibold"><option value="all">All languages</option>{languages.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</select></label><label className="text-sm font-bold text-[#1E1B4B]">Level<select value={filterLevel} onChange={e=>setFilterLevel(e.target.value)} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-3 font-semibold"><option value="all">All levels</option>{['beginner','elementary','intermediate','advanced'].map(v=><option key={v}>{v}</option>)}</select></label></div>
      {loading?<p className="py-8 text-center text-sm text-[#4C477A]">Loading vocabulary…</p>:visible.length===0?<p className="py-8 text-center text-sm text-[#4C477A]">No vocabulary matches these filters.</p>:<div className="overflow-x-auto border border-[#D4CCF7]"><table className="w-full text-left text-sm"><thead className="border-b-2 border-[#1E1B4B] bg-[#F5F3FF] text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]"><tr><th className="px-4 py-3">Term & meaning</th><th className="px-4 py-3">Details</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-[#D4CCF7]">{visible.map(word=><tr key={word.id} className="hover:bg-[#F9F8FF]"><td className="px-4 py-3"><p dir="auto" className="font-bold text-[#1E1B4B]">{word.term} <span className="font-normal text-[#4C477A]">— {word.translation}</span></p></td><td className="px-4 py-3 text-xs text-[#4C477A]">{languages.find(l=>l.code===word.language_code)?.name} · {word.level} · {word.category_code}</td><td className="px-4 py-3"><span className={`inline-block border px-2.5 py-0.5 text-xs font-bold ${word.is_published?'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]':'border-[#D4CCF7] bg-[#F5F3FF] text-[#4C477A]'}`}>{word.is_published?'Published':'Draft'}</span></td><td className="px-4 py-3 text-right"><div className="inline-flex gap-2"><button onClick={()=>{setDraft({...word});setErrors({})}} className="border border-[#1E1B4B] bg-white px-3 py-1.5 text-xs font-bold text-[#1E1B4B] hover:bg-[#ECE8FF]">Edit</button><button onClick={()=>void remove(word)} aria-label={`Delete ${word.term}`} className="border border-[#DC2626] p-1.5 text-[#991B1B] hover:bg-[#FEF2F2]"><Trash size={15}/></button></div></td></tr>)}</tbody></table></div>}
    </>}
  </section>
}
