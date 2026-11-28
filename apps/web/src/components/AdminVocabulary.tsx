import { useEffect, useState } from 'react'
import { FloppyDisk, Plus, Trash, ArrowsClockwise } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type Word = {
  id?: string; language_code: string; category_code: string; level: string; term: string; translation: string
  pronunciation: string; part_of_speech: string; example_target: string; example_translation: string
  sort_order: number; is_published: boolean
}
const emptyWord = (): Word => ({ language_code:'fr',category_code:'vocabulary',level:'beginner',term:'',translation:'',pronunciation:'',part_of_speech:'',example_target:'',example_translation:'',sort_order:1,is_published:false })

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
  return <section className="rounded-3xl border border-[#e5ebe4] bg-white p-5 sm:p-7 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Vocabulary library</h2><p className="text-sm text-[#75817f]">Manage words, meanings, pronunciation and example sentences.</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="rounded-full border border-[#d7dfd9] px-4 py-2 text-sm font-semibold"><ArrowsClockwise size={16} className="mr-1 inline"/>Refresh</button><button onClick={()=>{setDraft(emptyWord());setErrors({})}} className="rounded-full bg-[#143f43] px-4 py-2 text-sm font-semibold text-white"><Plus size={16} className="mr-1 inline"/>New word</button></div></div>
    {draft ? <div id="vocabulary-editor" className="space-y-4 rounded-2xl bg-[#f7f8f5] p-5">
      <div className="flex items-center justify-between"><h3 className="font-bold">{draft.id?'Edit vocabulary':'Add vocabulary'}</h3><button onClick={()=>setDraft(null)} className="text-sm font-semibold text-[#28645c]">Cancel</button></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Language<select value={draft.language_code} onChange={e=>update('language_code',e.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3">{languages.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</select></label>
        <label className="text-sm font-semibold">Category<select value={draft.category_code} onChange={e=>update('category_code',e.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3">{categories.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
        <label className="text-sm font-semibold">Level<select value={draft.level} onChange={e=>update('level',e.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3">{['beginner','elementary','intermediate','advanced'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="text-sm font-semibold">Display order<input type="number" min={1} value={draft.sort_order} onChange={e=>update('sort_order',Number(e.target.value))} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3"/></label>
        {(['term','translation','pronunciation','part_of_speech','example_target','example_translation'] as const).map(key=><label key={key} className="text-sm font-semibold capitalize">{key.replaceAll('_',' ')}<input value={draft[key]} onChange={e=>update(key,e.target.value)} aria-invalid={!!errors[key]} className={`mt-1 w-full rounded-xl border bg-white p-3 font-normal ${errors[key]?'border-red-500':'border-[#dce3dc]'}`}/>{errors[key]&&<span className="mt-1 block text-xs text-red-600">{errors[key]}</span>}</label>)}
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={draft.is_published} onChange={e=>update('is_published',e.target.checked)}/> Publish for learners</label>
      <button disabled={saving} onClick={()=>void save()} className="rounded-full bg-[#143f43] px-5 py-3 font-semibold text-white disabled:opacity-50"><FloppyDisk size={17} className="mr-2 inline"/>{saving?'Saving…':'Save vocabulary'}</button>
    </div> : <>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Language<select value={filterLanguage} onChange={e=>setFilterLanguage(e.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3"><option value="all">All languages</option>{languages.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</select></label><label className="text-sm font-semibold">Level<select value={filterLevel} onChange={e=>setFilterLevel(e.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3"><option value="all">All levels</option>{['beginner','elementary','intermediate','advanced'].map(v=><option key={v}>{v}</option>)}</select></label></div>
      {loading?<p className="py-8 text-center text-sm text-[#75817f]">Loading vocabulary…</p>:visible.length===0?<p className="py-8 text-center text-sm text-[#75817f]">No vocabulary matches these filters.</p>:<div className="divide-y divide-[#edf0eb]">{visible.map(word=><div key={word.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p dir="auto" className="font-semibold">{word.term} <span className="font-normal text-[#71817b]">— {word.translation}</span></p><p className="mt-1 text-xs text-[#75817f]">{languages.find(l=>l.code===word.language_code)?.name} · {word.level} · {word.category_code} · {word.is_published?'Published':'Draft'}</p></div><div className="flex gap-2"><button onClick={()=>{setDraft({...word});setErrors({})}} className="rounded-full border border-[#d7dfd9] px-4 py-2 text-sm font-semibold">Edit</button><button onClick={()=>void remove(word)} aria-label={`Delete ${word.term}`} className="rounded-full p-2 text-red-600 hover:bg-red-50"><Trash size={17}/></button></div></div>)}</div>}
    </>}
  </section>
}
