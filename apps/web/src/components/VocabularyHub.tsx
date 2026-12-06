import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpenText, MagnifyingGlass, SpeakerHigh, CheckCircle, ArrowCounterClockwise } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'
import { speakText } from '../lib/speech'

type VocabularyItem = {
  id: string; language_code: string; category_code: string; level: string
  term: string; translation: string; pronunciation: string | null; part_of_speech: string | null
  example_target: string; example_translation: string
}
type VocabularyProgress = { vocabulary_item_id: string; status: 'learning' | 'known'; review_count: number }

export function VocabularyHub({ languageCode, preferredLevel = 'beginner', autoplayPronunciation = false }: { languageCode: string; preferredLevel?: string; autoplayPronunciation?: boolean }) {
  const { showError } = useToast()
  const [items, setItems] = useState<VocabularyItem[]>([])
  const [progress, setProgress] = useState<Record<string, VocabularyProgress>>({})
  const [level, setLevel] = useState(preferredLevel)
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const reviewRequestId = useRef(0)

  useEffect(() => { setLevel(preferredLevel) }, [preferredLevel])

  useEffect(() => {
    let cancelled = false
    reviewRequestId.current += 1
    setBusyId('')
    setItems([])
    setProgress({})
    setRevealed({})
    setCategory('all')
    setSearch('')
    async function load() {
      if (!supabase || !languageCode) { setLoading(false); return }
      setLoading(true)
      try {
        const [words, records] = await Promise.all([
          supabase.from('vocabulary_items').select('id,language_code,category_code,level,term,translation,pronunciation,part_of_speech,example_target,example_translation')
            .eq('language_code', languageCode).eq('level', level).eq('is_published', true).order('sort_order'),
          supabase.from('vocabulary_progress').select('vocabulary_item_id,status,review_count'),
        ])
        if (cancelled) return
        if (words.error) {
          setItems([])
          showError('We could not load vocabulary. Refresh and try again.', 'vocabulary-area', 'Vocabulary')
        } else {
          setItems((words.data ?? []) as VocabularyItem[])
        }
        if (records.error) {
          setProgress({})
          showError('We could not load your vocabulary progress. Refresh and try again.', 'vocabulary-area', 'Vocabulary')
        } else {
          const next: Record<string, VocabularyProgress> = {}
          for (const row of (records.data ?? []) as VocabularyProgress[]) next[row.vocabulary_item_id] = row
          setProgress(next)
        }
      } catch {
        if (!cancelled) {
          setItems([])
          setProgress({})
          showError('We could not load vocabulary. Refresh and try again.', 'vocabulary-area', 'Vocabulary')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
      reviewRequestId.current += 1
    }
  }, [languageCode, level])

  const categories = useMemo(() => [...new Set(items.map(item => item.category_code))], [items])
  const filtered = useMemo(() => items.filter(item =>
    (category === 'all' || item.category_code === category)
    && [item.term,item.translation,item.example_target,item.example_translation].some(value => value.toLowerCase().includes(search.toLowerCase().trim()))
  ), [items,category,search])
  const knownCount = items.filter(item => progress[item.id]?.status === 'known').length

  function revealItem(item: VocabularyItem) {
    setRevealed(current => ({ ...current, [item.id]: true }))
    if (autoplayPronunciation) speak(item)
  }

  async function review(item: VocabularyItem, known: boolean) {
    if (!supabase || busyId) return
    const requestId = ++reviewRequestId.current
    setBusyId(item.id)
    try {
      const { data, error } = await supabase.rpc('review_vocabulary_item', { p_vocabulary_item_id: item.id, p_mark_known: known })
      if (requestId !== reviewRequestId.current) return
      if (error) showError('We could not save this review. Please try again.', 'vocabulary-area', 'Vocabulary')
      else {
        setProgress(current => ({ ...current, [item.id]: data as VocabularyProgress }))
        window.dispatchEvent(new Event('linguanest:activity-updated'))
      }
    } catch {
      if (requestId === reviewRequestId.current) {
        showError('We could not save this review. Please try again.', 'vocabulary-area', 'Vocabulary')
      }
    } finally {
      if (requestId === reviewRequestId.current) setBusyId('')
    }
  }

  async function speakTextForItem(text: string, item: VocabularyItem) {
    const result = await speakText(text, item.language_code)
    if (!result.ok) showError(result.message, 'vocabulary-area', 'Vocabulary pronunciation')
  }

  function speak(item: VocabularyItem) {
    void speakTextForItem(item.term, item)
  }

  return (
    <section id="vocabulary-area" className="mt-10 scroll-mt-24 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#398078]">Word builder</p><h2 className="mt-1 text-2xl font-bold">Vocabulary practice</h2><p className="mt-1 text-sm text-[#71817b]">Learn useful words, reveal their meanings and track what you know.</p></div>
        <div className="rounded-2xl border border-[#e5ebe4] bg-white px-5 py-3"><p className="text-xs text-[#71817b]">Known in this level</p><p className="text-xl font-bold">{knownCount} <span className="text-sm font-medium text-[#8a9993]">/ {items.length}</span></p></div>
      </div>
      <div className="grid gap-3 rounded-2xl border border-[#e5ebe4] bg-white p-4 sm:grid-cols-[1fr_180px_220px]">
        <label className="relative block text-sm font-semibold"><span className="sr-only">Search vocabulary</span><MagnifyingGlass size={18} className="absolute left-3 top-3.5 text-[#83908b]" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search words or meanings" className="w-full rounded-xl border border-[#dce3dc] py-3 pl-10 pr-3 font-normal" /></label>
        <label className="text-sm font-semibold">Learning level<select value={level} onChange={event => setLevel(event.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3">{['beginner','elementary','intermediate','advanced'].map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="text-sm font-semibold">Category<select value={category} onChange={event => setCategory(event.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3"><option value="all">All categories</option>{categories.map(value => <option key={value} value={value}>{value.replaceAll('-',' ')}</option>)}</select></label>
      </div>
      {loading ? <div className="rounded-2xl bg-white p-8 text-sm text-[#71817b]">Loading vocabulary…</div>
        : filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-[#cbd9ce] bg-white p-8 text-center"><BookOpenText size={28} className="mx-auto text-[#398078]" /><p className="mt-3 font-semibold">No vocabulary found</p><p className="mt-1 text-sm text-[#71817b]">Try another search or choose a different level.</p></div>
        : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map(item => {
          const isRevealed = !!revealed[item.id]
          const isKnown = progress[item.id]?.status === 'known'
          return <article key={item.id} className="flex flex-col rounded-2xl border border-[#e5ebe4] bg-white p-5">
            <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-[#f2f5ef] px-3 py-1 text-xs font-semibold capitalize text-[#687875]">{item.category_code.replaceAll('-',' ')}</span>{isKnown && <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#398078]"><CheckCircle size={15} weight="fill" /> Known</span>}</div>
            <div className="mt-5 flex items-center gap-2"><h3 dir="auto" className="text-2xl font-bold">{item.term}</h3><button onClick={() => speak(item)} aria-label={`Hear ${item.term}`} className="rounded-full p-2 text-[#398078] hover:bg-[#eaf5ed]"><SpeakerHigh size={19} /></button></div>
            {item.pronunciation && <p className="mt-1 text-sm text-[#8a9993]">{item.pronunciation}</p>}
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#8a9993]">Meaning</p>
            {isRevealed ? <><p className="mt-1 text-lg font-semibold text-[#28645c]">{item.translation}</p>{item.part_of_speech && <p className="mt-1 text-xs italic text-[#83908b]">{item.part_of_speech}</p>}<div className="mt-4 rounded-xl bg-[#f7f8f5] p-3"><div className="flex items-start justify-between gap-2"><p dir="auto" className="font-semibold">{item.example_target}</p><button type="button" onClick={() => void speakTextForItem(item.example_target, item)} aria-label={`Hear example ${item.example_target}`} className="shrink-0 rounded-full p-2 text-[#398078] hover:bg-[#eaf5ed]"><SpeakerHigh size={17} /></button></div><p className="mt-1 text-sm text-[#71817b]">{item.example_translation}</p></div></>
              : <button onClick={() => revealItem(item)} className="mt-2 rounded-xl border border-dashed border-[#9bbcaf] bg-[#f7fbf7] px-4 py-4 text-left text-sm font-semibold text-[#28645c]">Reveal meaning and example</button>}
            <div className="mt-auto flex gap-2 pt-5">{isRevealed && <><button disabled={busyId===item.id} onClick={() => void review(item,false)} className="flex-1 rounded-full border border-[#d7dfd9] px-3 py-2 text-sm font-semibold disabled:opacity-50"><ArrowCounterClockwise size={15} className="mr-1 inline" /> Practise again</button><button disabled={busyId===item.id} onClick={() => void review(item,true)} className="flex-1 rounded-full bg-[#143f43] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">I know this</button></>}</div>
            {progress[item.id]?.review_count ? <p className="mt-3 text-xs text-[#8a9993]">Reviewed {progress[item.id].review_count} times</p> : null}
          </article>
        })}</div>}
    </section>
  )
}
