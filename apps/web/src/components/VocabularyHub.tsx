import { useEffect, useMemo, useRef, useState } from 'react'
import { CustomSelect } from './CustomSelect'
import { BookOpenTextIcon as BookOpenText, MagnifyingGlassIcon as MagnifyingGlass, SpeakerHighIcon as SpeakerHigh, CheckCircleIcon as CheckCircle, ArrowCounterClockwiseIcon as ArrowCounterClockwise } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'
import { speakText } from '../lib/speech'
import { SpeechHelp } from './SpeechHelp'

type VocabularyItem = {
  id: string; language_code: string; category_code: string; level: string
  term: string; translation: string; pronunciation: string | null; part_of_speech: string | null
  example_target: string; example_translation: string
}
type VocabularyProgress = { vocabulary_item_id: string; status: 'learning' | 'known'; review_count: number }

export function VocabularyHub({ languageCode, preferredLevel = 'beginner', autoplayPronunciation = false }: { languageCode: string; preferredLevel?: string; autoplayPronunciation?: boolean }) {
  const { showError, showFeedback } = useToast()
  const [items, setItems] = useState<VocabularyItem[]>([])
  const [progress, setProgress] = useState<Record<string, VocabularyProgress>>({})
  const [level, setLevel] = useState(preferredLevel)
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [speechHelp, setSpeechHelp] = useState<{ message: string; text: string; item: VocabularyItem } | null>(null)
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
        showFeedback(known ? 'This word is now marked as known.' : 'Your vocabulary review has been saved.', true)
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
    setSpeechHelp(null)
    const result = await speakText(text, item.language_code)
    if (!result.ok && result.reason === 'missing-voice') {
      setSpeechHelp({ message: result.message, text, item })
    } else if (!result.ok) {
      showError(result.message, 'vocabulary-area', 'Vocabulary pronunciation')
    }
  }

  function speak(item: VocabularyItem) {
    void speakTextForItem(item.term, item)
  }

  return (
    <section id="vocabulary-area" className="mt-10 scroll-mt-24 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Word builder</p><h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">Vocabulary practice</h2><p className="mt-1 text-sm text-[#4C477A]">Learn useful words, reveal their meanings and track what you know.</p></div>
        <div className="border-2 border-[#1E1B4B] bg-[#F0E100] px-5 py-3 text-[#1E1B4B]"><p className="text-xs font-extrabold uppercase tracking-wider">Known in this level</p><p className="font-mono text-xl font-bold">{knownCount} <span className="text-sm font-semibold">/ {items.length}</span></p></div>
      </div>
      {speechHelp && <SpeechHelp languageCode={speechHelp.item.language_code} message={speechHelp.message} onRetry={() => { void speakTextForItem(speechHelp.text, speechHelp.item) }} />}
      <div className="grid items-center gap-3 border-2 border-[#1E1B4B] bg-white p-4 sm:grid-cols-[minmax(0,1fr)_180px_220px]">
        <label className="relative block self-center text-sm font-bold text-[#1E1B4B]"><span className="sr-only">Search vocabulary</span><MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4C477A]" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search words or meanings" className="w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] py-3 pl-10 pr-3 font-normal text-[#1E1B4B]" /></label>
        <label className="block text-sm font-bold text-[#1E1B4B]">Learning level<div className="mt-1"><CustomSelect ariaLabel="Learning level" value={level} onChange={setLevel} options={['beginner','elementary','intermediate','advanced'].map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} /></div></label>
        <label className="block text-sm font-bold text-[#1E1B4B]">Category<div className="mt-1"><CustomSelect ariaLabel="Vocabulary category" value={category} onChange={setCategory} options={[{ value: 'all', label: 'All categories' }, ...categories.map(value => ({ value, label: value.replaceAll('-', ' ') }))]} /></div></label>
      </div>
      {loading ? <div className="border-2 border-[#1E1B4B] bg-white p-8 text-sm font-medium text-[#4C477A]">Loading vocabulary…</div>
        : filtered.length === 0 ? <div className="border-2 border-dashed border-[#834DFB] bg-white p-8 text-center"><BookOpenText size={28} className="mx-auto text-[#834DFB]" /><p className="mt-3 font-bold text-[#1E1B4B]">No vocabulary found</p><p className="mt-1 text-sm text-[#4C477A]">Try another search or choose a different level.</p></div>
        : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map(item => {
          const isRevealed = !!revealed[item.id]
          const isKnown = progress[item.id]?.status === 'known'
          return <article key={item.id} className={`flex flex-col border-2 bg-white p-5 ${isKnown ? 'border-[#1E1B4B] shadow-[4px_4px_0_0_#F0E100]' : 'border-[#1E1B4B]'}`}>
            <div className="flex items-start justify-between gap-3"><span className="border border-[#D4CCF7] bg-[#F5F3FF] px-3 py-1 text-xs font-bold capitalize text-[#4C477A]">{item.category_code.replaceAll('-',' ')}</span>{isKnown && <span className="inline-flex items-center gap-1 border border-[#1E1B4B] bg-[#F0E100] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1B4B]"><CheckCircle size={14} weight="fill" /> Known</span>}</div>
            <div className="mt-5 flex items-center gap-2"><h3 dir="auto" className="text-2xl font-extrabold text-[#1E1B4B]">{item.term}</h3><button onClick={() => speak(item)} aria-label={`Hear ${item.term}`} className="border border-transparent p-2 text-[#834DFB] hover:border-[#D4CCF7] hover:bg-[#F5F3FF]"><SpeakerHigh size={19} /></button></div>
            {item.pronunciation && <p className="mt-1 text-sm text-[#4C477A]">{item.pronunciation}</p>}
            <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Meaning</p>
            {isRevealed ? <><p className="mt-1 text-lg font-extrabold text-[#834DFB]">{item.translation}</p>{item.part_of_speech && <p className="mt-1 text-xs italic text-[#4C477A]">{item.part_of_speech}</p>}<div className="mt-4 border border-[#D4CCF7] bg-[#F5F3FF] p-3"><div className="flex items-start justify-between gap-2"><p dir="auto" className="font-bold text-[#1E1B4B]">{item.example_target}</p><button type="button" onClick={() => void speakTextForItem(item.example_target, item)} aria-label={`Hear example ${item.example_target}`} className="shrink-0 p-1.5 text-[#834DFB] hover:bg-[#EDE9FE]"><SpeakerHigh size={17} /></button></div><p className="mt-1 text-sm text-[#4C477A]">{item.example_translation}</p></div></>
              : <button onClick={() => revealItem(item)} className="mt-2 border-2 border-dashed border-[#834DFB] bg-[#F5F3FF] px-4 py-4 text-left text-sm font-extrabold text-[#1E1B4B] hover:bg-[#EDE9FE]">Reveal meaning and example</button>}
            <div className="mt-auto flex gap-2 pt-5">{isRevealed && <><button disabled={busyId===item.id} onClick={() => void review(item,false)} className="flex-1 border-2 border-[#1E1B4B] bg-white px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF] disabled:opacity-50"><ArrowCounterClockwise size={14} className="mr-1 inline" /> Practise again</button><button disabled={busyId===item.id} onClick={() => void review(item,true)} className="ln-primary-action flex-1 px-3 py-2 text-xs font-extrabold uppercase tracking-wider disabled:opacity-50">I know this</button></>}</div>
            {progress[item.id]?.review_count ? <p className="mt-3 text-xs font-medium text-[#4C477A]">Reviewed {progress[item.id].review_count} times</p> : null}
          </article>
        })}</div>}
    </section>
  )
}
