import { useCallback, useEffect, useState } from 'react'
import { ArrowsClockwiseIcon as Refresh, FloppyDiskIcon as Save } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'

type LanguageRow = {
  code: string
  name: string
  native_name: string
  is_active: boolean
  sort_order: number
  active_learners: number
  published_lessons: number
}

export function AdminLanguageCatalogue() {
  const [languages, setLanguages] = useState<LanguageRow[]>([])
  const [drafts, setDrafts] = useState<Record<string, Pick<LanguageRow, 'name' | 'native_name' | 'is_active'>>>({})
  const [loading, setLoading] = useState(true)
  const [savingCode, setSavingCode] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    setError('')
    const { data, error: loadError } = await supabase.rpc('admin_list_language_catalogue')
    if (loadError) {
      setError('Could not load the language catalogue. Refresh and try again.')
    } else {
      const rows = (data ?? []) as LanguageRow[]
      setLanguages(rows)
      setDrafts(Object.fromEntries(rows.map((row) => [row.code, {
        name: row.name,
        native_name: row.native_name,
        is_active: row.is_active,
      }])))
    }
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  function updateDraft(code: string, patch: Partial<Pick<LanguageRow, 'name' | 'native_name' | 'is_active'>>) {
    setDrafts((current) => ({ ...current, [code]: { ...current[code], ...patch } }))
    setNotice('')
  }

  async function save(code: string) {
    if (!supabase) return
    const draft = drafts[code]
    if (!draft) return
    setSavingCode(code)
    setError('')
    setNotice('')
    const { error: saveError } = await supabase.rpc('admin_update_language_catalogue', {
      p_language_code: code,
      p_name: draft.name.trim(),
      p_native_name: draft.native_name.trim(),
      p_is_active: draft.is_active,
    })
    if (saveError) {
      const message = saveError.message ?? ''
      if (/active learner enrolments/i.test(message)) {
        setError('This language still has active learners. Keep it enabled so their learning space and progress remain accessible.')
      } else if (/english must remain active/i.test(message)) {
        setError('English is the default course and must remain active.')
      } else if (/administrator access required|42501/i.test(message)) {
        setError('Administrator access has expired. Sign in again.')
      } else {
        setError('Could not save this language. Check the names and try again.')
      }
      setSavingCode(null)
      return
    }
    setNotice(`${draft.name.trim()} was updated.`)
    await load()
    setSavingCode(null)
  }

  if (loading) return <section className="border-2 border-[#1E1B4B] bg-white p-6 text-sm font-semibold text-[#4C477A]">Loading language catalogue…</section>

  return (
    <section className="space-y-5 border-2 border-[#1E1B4B] bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D4CCF7] pb-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#834DFB]">Course configuration</p>
          <h2 className="font-display mt-1 text-xl font-semibold text-[#1E1B4B]">Language catalogue</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#4C477A]">Edit the display names of the ten supported languages and control availability for new enrolments. Language codes, speech support and existing learner history are protected.</p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF]"><Refresh size={15} /> Refresh</button>
      </div>
      {error && <p role="alert" className="border-2 border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#991B1B]">{error}</p>}
      {notice && <p role="status" className="border-2 border-[#834DFB] bg-[#F5F3FF] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">{notice}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {languages.map((language) => {
          const draft = drafts[language.code] ?? language
          const dirty = draft.name !== language.name || draft.native_name !== language.native_name || draft.is_active !== language.is_active
          const blocked = language.code === 'en' || language.active_learners > 0
          return (
            <article key={language.code} className="space-y-4 border-2 border-[#1E1B4B] bg-[#F9F8FF] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><h3 className="font-extrabold text-[#1E1B4B]">{language.name}</h3><p className="mt-1 font-mono text-xs text-[#4C477A]">{language.code.toUpperCase()} · Order {language.sort_order}</p></div>
                <span className={`border px-3 py-1 text-xs font-extrabold ${draft.is_active ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-[#D4CCF7] bg-white text-[#4C477A]'}`}>{draft.is_active ? 'Available' : 'Disabled'}</span>
              </div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Display name<input value={draft.name} maxLength={60} onChange={(event) => updateDraft(language.code, { name: event.target.value })} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white px-3 py-2.5 text-sm font-medium normal-case tracking-normal" /></label>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Native name<input value={draft.native_name} maxLength={80} onChange={(event) => updateDraft(language.code, { native_name: event.target.value })} dir="auto" className="mt-1 w-full border-2 border-[#1E1B4B] bg-white px-3 py-2.5 text-sm font-medium normal-case tracking-normal" /></label>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D4CCF7] pt-3">
                <div className="text-xs leading-5 text-[#4C477A]"><p>{language.published_lessons} published lessons · {language.active_learners} active learners</p>{blocked && <p className="mt-1">{language.code === 'en' ? 'English must stay active.' : 'Availability is locked while learners are enrolled.'}</p>}</div>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1E1B4B]"><input type="checkbox" checked={draft.is_active} disabled={blocked} onChange={(event) => updateDraft(language.code, { is_active: event.target.checked })} className="size-4 accent-[#834DFB]" /> Available for enrolment</label>
              </div>
              <div className="flex justify-end"><button type="button" onClick={() => void save(language.code)} disabled={!dirty || savingCode !== null || !draft.name.trim() || !draft.native_name.trim()} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#1E1B4B] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#834DFB] disabled:cursor-not-allowed disabled:opacity-40"><Save size={15} /> {savingCode === language.code ? 'Saving…' : 'Save changes'}</button></div>
            </article>
          )
        })}
      </div>
      <p className="border border-[#D4CCF7] bg-[#F5F3FF] p-4 text-xs leading-5 text-[#4C477A]">Adding or deleting a language is intentionally unavailable: each supported language needs a maintained speech locale, flag asset, translation set and curriculum. Disabling a language is also blocked while any learner is enrolled, preserving access to their course history.</p>
    </section>
  )
}
