import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { ArrowRight, BookOpenText, CheckCircle, GlobeHemisphereWest, GraduationCap, LockKey, SignOut, Sparkle } from '@phosphor-icons/react'
import { supabase } from './lib/supabase'

type Language = { code: string; name: string; native_name: string }
type Enrolment = { id: string; language_code: string; is_active: boolean }

const languageFlags: Record<string, string> = {
  fr: '🇫🇷', de: '🇩🇪', es: '🇪🇸', ja: '🇯🇵', ko: '🇰🇷',
  ta: 'தமிழ்', hi: '🇮🇳', zh: '🇨🇳', ar: '🇸🇦',
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [languages, setLanguages] = useState<Language[]>([])
  const [active, setActive] = useState<Enrolment | null>(null)
  const [loadingLearning, setLoadingLearning] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true)
      return
    }
    let mounted = true
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return
      if (sessionError) setError(sessionError.message)
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setMessage('')
      setError('')
    })
    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session || !supabase) {
      setLanguages([])
      setActive(null)
      return
    }
    let cancelled = false
    setLoadingLearning(true)
    async function loadLearningData() {
      const [languageResult, enrolmentResult] = await Promise.all([
        supabase!.from('languages').select('code,name,native_name').eq('is_active', true).order('sort_order'),
        supabase!.from('user_languages').select('id,language_code,is_active').eq('is_active', true).maybeSingle(),
      ])
      if (cancelled) return
      if (languageResult.error) setError(languageResult.error.message)
      else setLanguages(languageResult.data ?? [])
      if (enrolmentResult.error) setError(enrolmentResult.error.message)
      else setActive(enrolmentResult.data)
      setLoadingLearning(false)
    }
    void loadLearningData()
    return () => { cancelled = true }
  }, [session])

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        })
        if (authError) throw authError
        if (!data.session) {
          setMessage('Account created. Check your email for the confirmation link, then sign in.')
        } else {
          setMessage('Your account is ready. Choose your learning language below.')
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (authError) throw authError
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Authentication failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function chooseLanguage(code: string) {
    if (!supabase) return
    setBusy(true)
    setError('')
    setMessage('')
    const { data, error: switchError } = await supabase.rpc('switch_learning_language', {
      p_language_code: code,
    })
    if (switchError) {
      setError(switchError.message)
    } else {
      setActive(Array.isArray(data) ? data[0] ?? null : data)
      setMessage('Your learning language has been saved.')
    }
    setBusy(false)
  }

  async function signOut() {
    if (!supabase) return
    setBusy(true)
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) setError(signOutError.message)
    setBusy(false)
  }

  if (!supabase) {
    return <main className="grid min-h-screen place-items-center bg-[#faf8f2] p-6"><section className="max-w-lg rounded-3xl bg-white p-8 shadow-xl"><h1 className="text-2xl font-bold">Connect LinguaNest to Supabase</h1><p className="mt-3 leading-7 text-[#52616b]">Add the project URL and publishable key to <code>apps/web/.env.local</code>, then restart the Vite development server.</p><p className="mt-4 text-sm text-[#52616b]">Required: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.</p></section></main>
  }

  if (!authReady) {
    return <main className="grid min-h-screen place-items-center bg-[#faf8f2] text-[#52616b]">Loading your learning space…</main>
  }

  return (
    <main className="min-h-screen bg-[#faf8f2] text-[#20383a]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <a href="/" className="flex items-center gap-3 font-bold tracking-tight">
          <span className="grid size-10 place-items-center rounded-2xl bg-[#143f43] text-[#d5f0e6]"><BookOpenText size={22} weight="bold" /></span>
          <span className="text-xl">LinguaNest</span>
        </a>
        {session ? <button onClick={() => void signOut()} disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-[#d7dfd9] bg-white px-4 py-2 text-sm font-semibold hover:bg-[#f2f5ef] disabled:opacity-50"><SignOut size={17} /> Sign out</button> : <span className="text-sm text-[#75817f]">Learn. Practice. Communicate.</span>}
      </header>

      {!session ? (
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-8 md:grid-cols-[1fr_0.85fr] md:pt-16">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d5e6dc] bg-white px-4 py-2 text-sm font-semibold text-[#28645c]"><Sparkle size={16} weight="fill" /> Your next language starts here</div>
            <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl">A new language.<br /><span className="text-[#398078]">A wider world.</span></h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#52616b]">Create your learning account, choose a language, and build practical communication skills one lesson at a time.</p>
            <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold text-[#52616b]"><span className="rounded-full bg-white px-4 py-2">Guided lessons</span><span className="rounded-full bg-white px-4 py-2">Useful vocabulary</span><span className="rounded-full bg-white px-4 py-2">Progress tracking</span></div>
          </div>
          <section className="rounded-[2rem] border border-[#e7e7dd] bg-white p-7 shadow-[0_24px_80px_-35px_rgba(20,63,67,0.3)] sm:p-9">
            <div className="mb-7 flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[#e4f3eb] text-[#28645c]"><LockKey size={25} /></span><div><h2 className="text-2xl font-bold">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h2><p className="mt-1 text-sm text-[#75817f]">{mode === 'signup' ? 'Start your language-learning journey' : 'Sign in to continue learning'}</p></div></div>
            <form onSubmit={(event) => void handleAuth(event)} className="space-y-4">
              {mode === 'signup' && <label className="block text-sm font-semibold">Display name<input required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#398078] focus:ring-2 focus:ring-[#398078]/15" placeholder="Your name" /></label>}
              <label className="block text-sm font-semibold">Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#398078] focus:ring-2 focus:ring-[#398078]/15" placeholder="you@example.com" /></label>
              <label className="block text-sm font-semibold">Password<input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#398078] focus:ring-2 focus:ring-[#398078]/15" placeholder="At least 8 characters" /></label>
              {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
              {message && <p role="status" className="rounded-xl bg-[#eaf5ed] px-4 py-3 text-sm text-[#28645c]">{message}</p>}
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#143f43] px-6 py-4 font-bold text-white transition hover:bg-[#20565a] disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={18} /></button>
            </form>
            <p className="mt-6 text-center text-sm text-[#64716e]">{mode === 'signup' ? 'Already have an account?' : 'New to LinguaNest?'} <button className="font-bold text-[#28645c] underline-offset-4 hover:underline" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); setMessage('') }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p>
          </section>
        </section>
      ) : (
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-8 md:pt-14">
          <div className="rounded-[2rem] bg-[#143f43] p-7 text-white sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#b6ded0]">Your learning space</p>
            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Welcome{session.user.user_metadata?.display_name ? `, ${session.user.user_metadata.display_name}` : ''}.</h1>
            <p className="mt-3 max-w-2xl leading-7 text-[#d5e9df]">Choose one additional language to begin. English remains your default interface language.</p>
          </div>
          {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="mt-6 rounded-xl bg-[#eaf5ed] px-4 py-3 text-sm text-[#28645c]">{message}</p>}
          <div className="mt-10 flex items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.14em] text-[#398078]">Language selection</p><h2 className="mt-2 text-2xl font-bold">What would you like to learn?</h2></div><GlobeHemisphereWest size={34} className="text-[#398078]" /></div>
          {loadingLearning ? <p className="mt-8 text-[#64716e]">Loading languages…</p> : <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {languages.map((language) => {
              const selected = active?.language_code === language.code
              return <button key={language.code} onClick={() => void chooseLanguage(language.code)} disabled={busy} aria-pressed={selected} className={`rounded-2xl border p-5 text-left transition disabled:opacity-60 ${selected ? 'border-[#398078] bg-[#eaf5ed] ring-2 ring-[#398078]/20' : 'border-[#e4e9e1] bg-white hover:-translate-y-0.5 hover:border-[#9ac8b6] hover:shadow-md'}`}>
                <div className="flex items-center justify-between"><span className="text-2xl">{languageFlags[language.code] ?? '🌐'}</span>{selected && <CheckCircle size={22} weight="fill" className="text-[#398078]" />}</div>
                <h3 className="mt-4 text-lg font-bold">{language.name}</h3><p className="mt-1 text-sm text-[#75817f]">{language.native_name}</p>
                <p className="mt-4 text-sm font-semibold text-[#28645c]">{selected ? 'Currently learning' : active ? 'Switch to this language' : 'Start learning'} <ArrowRight size={15} className="ml-1 inline" /></p>
              </button>
            })}
          </div>}
          {active && <div className="mt-8 rounded-2xl border border-[#dce9df] bg-white p-6"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#e4f3eb] text-[#28645c]"><GraduationCap size={24} /></span><div><p className="text-sm text-[#75817f]">Your active language</p><p className="font-bold">{languages.find((item) => item.code === active.language_code)?.name ?? active.language_code}</p></div></div><p className="mt-4 text-sm leading-6 text-[#64716e]">Your language selection is saved to your account. Previous language enrolments are retained when you switch.</p></div>}
        </section>
      )}
      <footer className="border-t border-[#e9e9df] px-6 py-8 text-center text-sm text-[#75817f]">© {new Date().getFullYear()} LinguaNest · Learn. Practice. Communicate.</footer>
    </main>
  )
}
