import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowRight, BookOpenText, CheckCircle, GlobeHemisphereWest, GraduationCap,
  LockKey, SignOut, Sparkle, Target, ChartLineUp, Flame, Trophy,
} from '@phosphor-icons/react'
import { supabase } from './lib/supabase'
import { LearningHub } from './components/LearningHub'
import { VocabularyHub } from './components/VocabularyHub'
import { AdminDashboard } from './components/AdminDashboard'
import { useToast } from './components/ToastProvider'

type Language = { code: string; name: string; native_name: string }
type Enrolment = { id: string; language_code: string; is_active: boolean }


function friendlyAppError(error: unknown, fallback: string): string {
  const candidate = error as { message?: unknown; code?: unknown }
  const message = typeof candidate?.message === 'string' ? candidate.message : ''
  const code = typeof candidate?.code === 'string' ? candidate.code : ''
  const lower = message.toLowerCase()

  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return "We couldn’t connect to LinguaNest. Check your internet connection and try again."
  }
  if (/invalid login credentials|invalid email or password/.test(lower)) {
    return "The email address or password is incorrect. Check your details and try again."
  }
  if (/email not confirmed/.test(lower)) {
    return "Please confirm your email address using the link we sent you, then sign in."
  }
  if (/already registered|user already registered/.test(lower)) {
    return "An account with this email address already exists. Sign in instead."
  }
  if (/password should be at least|password is too short|weak_password/.test(lower) || code === 'weak_password') {
    return "Choose a stronger password with at least 8 characters."
  }
  if (code === '42501') {
    return "Your session may have expired or you don’t have permission to do that. Sign in again and retry."
  }
  if (code.startsWith('PGRST')) {
    return "We couldn’t complete that request. Refresh the page and try again."
  }
  return fallback
}

const languageFlags: Record<string, string> = {
  fr: '🇫🇷', de: '🇩🇪', es: '🇪🇸', ja: '🇯🇵', ko: '🇰🇷',
  ta: 'தமிழ்', hi: '🇮🇳', zh: '🇨🇳', ar: '🇸🇦',
}


export default function App() {
  const { showError } = useToast()
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [profileName, setProfileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [languages, setLanguages] = useState<Language[]>([])
  const [active, setActive] = useState<Enrolment | null>(null)
  const [loadingLearning, setLoadingLearning] = useState(false)
  const [completedLessons, setCompletedLessons] = useState(0)
  const [showLanguagePicker, setShowLanguagePicker] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [workspace, setWorkspace] = useState<'learner' | 'admin'>('learner')

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true)
      return
    }
    let mounted = true
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return
      if (sessionError) showError(friendlyAppError(sessionError, 'We couldn’t restore your session. Please sign in again.'), 'auth-form', 'Sign-in form')
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setMessage('')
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
      setProfileName('')
      setIsAdmin(false)
      setWorkspace('learner')
      return
    }
    let cancelled = false
    const userId = session.user.id
    setLoadingLearning(true)
    async function loadLearningData() {
      const [languageResult, enrolmentResult, profileResult, roleResult] = await Promise.all([
        supabase!.from('languages').select('code,name,native_name').eq('is_active', true).order('sort_order'),
        supabase!.from('user_languages').select('id,language_code,is_active').eq('is_active', true).maybeSingle(),
        supabase!.from('profiles').select('display_name').eq('id', userId).maybeSingle(),
        supabase!.from('user_roles').select('role').eq('user_id', userId).eq('role', 'admin').maybeSingle(),
      ])
      if (cancelled) return
      if (languageResult.error) showError(friendlyAppError(languageResult.error, 'We couldn’t load the available languages. Refresh and try again.'), 'language-picker', 'Language selection')
      else setLanguages(languageResult.data ?? [])
      if (enrolmentResult.error) showError(friendlyAppError(enrolmentResult.error, 'We couldn’t load your selected language. Refresh and try again.'), 'language-picker', 'Language selection')
      else setActive(enrolmentResult.data)
      if (profileResult.error) showError(friendlyAppError(profileResult.error, 'We couldn’t load your profile. Refresh and try again.'))
      else setProfileName(profileResult.data?.display_name?.trim() || '')
      if (roleResult.error) showError(friendlyAppError(roleResult.error, 'We couldn’t verify your account permissions. Refresh and try again.'))
      else {
        const admin = roleResult.data?.role === 'admin'
        setIsAdmin(admin)
        setWorkspace(admin ? 'admin' : 'learner')
      }
      setLoadingLearning(false)
    }
    void loadLearningData()
    return () => { cancelled = true }
  }, [session])

  const activeLanguage = useMemo(
    () => languages.find((language) => language.code === active?.language_code) ?? null,
    [languages, active],
  )


  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        })
        if (authError) throw authError
        if (!data.session) setMessage('Account created. Check your email for the confirmation link, then sign in.')
        else setMessage('Your account is ready. Choose your learning language below.')
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (authError) throw authError
      }
    } catch (cause) {
      showError(friendlyAppError(cause, 'We couldn’t complete sign-in. Check your details and try again.'), 'auth-form', 'Sign-in form')
    } finally {
      setBusy(false)
    }
  }

  async function chooseLanguage(code: string) {
    if (!supabase) return
    setBusy(true)
    setMessage('')
    try {
      const { data, error: switchError } = await supabase.rpc('switch_learning_language', { p_language_code: code })
      if (switchError) {
        showError(friendlyAppError(switchError, 'We couldn’t change your learning language. Please try again.'), 'language-picker', 'Language selection')
        return
      }

      const enrolment = Array.isArray(data) ? data[0] ?? null : data
      if (!enrolment) {
        showError('Your language could not be updated. Please try again.', 'language-picker', 'Language selection')
        return
      }

      setActive(enrolment)
      setShowLanguagePicker(false)
      setMessage('Your learning language has been saved.')
    } catch {
      showError('We couldn’t change your learning language. Please try again.', 'language-picker', 'Language selection')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    if (!supabase) return
    setBusy(true)
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) showError(friendlyAppError(signOutError, 'We couldn’t sign you out. Please try again.'), 'account-actions', 'Account actions')
    setBusy(false)
  }

  if (!supabase) {
    return <main className="grid min-h-screen place-items-center bg-[#faf8f2] p-6"><section className="max-w-lg rounded-3xl bg-white p-8 shadow-xl"><h1 className="text-2xl font-bold">Connect LinguaNest to Supabase</h1><p className="mt-3 leading-7 text-[#52616b]">Add the project URL and publishable key to <code>apps/web/.env.local</code>, then restart the Vite development server.</p><p className="mt-4 text-sm text-[#52616b]">Required: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.</p></section></main>
  }

  if (!authReady) return <main className="grid min-h-screen place-items-center bg-[#faf8f2] text-[#52616b]">Loading your learning space…</main>

  return (
    <main className="min-h-screen bg-[#f7f8f5] text-[#20383a]">
      <header className="sticky top-0 z-30 border-b border-[#e7ebe5] bg-[#fbfcf9]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center gap-3 font-bold tracking-tight">
            <span className="grid size-10 place-items-center rounded-2xl bg-[#143f43] text-[#d5f0e6]"><BookOpenText size={22} weight="bold" /></span>
            <span className="text-xl">LinguaNest</span>
          </a>
          {session && <div id="account-actions" tabIndex={-1} className="flex items-center gap-3"><span className="hidden text-sm text-[#687875] sm:inline">{profileName || session.user.email}</span><button onClick={() => void signOut()} disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-[#d7dfd9] bg-white px-4 py-2 text-sm font-semibold hover:bg-[#f2f5ef] disabled:opacity-50"><SignOut size={17} /> Sign out</button></div>}
          {!session && <span className="text-sm text-[#75817f]">Learn. Practice. Communicate.</span>}
        </div>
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
            <form id="auth-form" tabIndex={-1} onSubmit={(event) => void handleAuth(event)} className="space-y-4">
              {mode === 'signup' && <label className="block text-sm font-semibold">Display name<input required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#398078] focus:ring-2 focus:ring-[#398078]/15" placeholder="Your name" /></label>}
              <label className="block text-sm font-semibold">Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#398078] focus:ring-2 focus:ring-[#398078]/15" placeholder="you@example.com" /></label>
              <label className="block text-sm font-semibold">Password<input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#398078] focus:ring-2 focus:ring-[#398078]/15" placeholder="At least 8 characters" /></label>
              
              {message && <p role="status" className="rounded-xl bg-[#eaf5ed] px-4 py-3 text-sm text-[#28645c]">{message}</p>}
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#143f43] px-6 py-4 font-bold text-white transition hover:bg-[#20565a] disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={18} /></button>
            </form>
            <p className="mt-6 text-center text-sm text-[#64716e]">{mode === 'signup' ? 'Already have an account?' : 'New to LinguaNest?'} <button className="font-bold text-[#28645c] underline-offset-4 hover:underline" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setMessage('') }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p>
          </section>
        </section>
      ) : (
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-7 sm:px-8 lg:grid-cols-[230px_minmax(0,1fr)] lg:py-10">
          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <p className="mb-3 px-3 text-xs font-bold uppercase tracking-[0.16em] text-[#8a9993]">Workspace</p>
            <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
              {isAdmin ? <>
                <button onClick={() => setWorkspace('admin')} className="rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#526a65] hover:bg-white">Admin content</button>
                <button onClick={() => setWorkspace('learner')} className="rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#526a65] hover:bg-white">Learner view</button>
              </> : [['Overview', '#overview'], ['Learning paths', '#learning-paths'], ['Vocabulary', '#vocabulary-area'], ['My languages', '#my-languages'], ['Daily goal', '#daily-goal']].map(([label, href]) => <a key={href} href={href} className="rounded-xl px-4 py-3 text-sm font-semibold text-[#526a65] transition hover:bg-white hover:text-[#143f43]">{label}</a>)}
            </nav>
            <div className="mt-7 hidden rounded-2xl border border-[#e2e9e1] bg-white p-4 lg:block"><p className="text-xs font-bold uppercase tracking-wider text-[#8a9993]">Your languages</p><p className="mt-3 flex items-center gap-2 text-sm font-semibold"><span>🇬🇧</span> English <span className="ml-auto text-xs text-[#398078]">Default</span></p>{activeLanguage && <p className="mt-3 flex items-center gap-2 text-sm font-semibold"><span>{languageFlags[activeLanguage.code] ?? '🌐'}</span>{activeLanguage.name}<span className="ml-auto text-xs text-[#398078]">Learning</span></p>}</div>
          </aside>

          <section className="min-w-0">
            {isAdmin && workspace === 'admin' ? <AdminDashboard /> : <>
            <section id="overview" className="overflow-hidden rounded-[2rem] bg-[#143f43] p-7 text-white sm:p-10">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b6ded0]">Your learning space</p><h1 className="mt-3 text-3xl font-bold sm:text-4xl">Welcome back{profileName ? `, ${profileName}` : ''}.</h1><p className="mt-3 max-w-2xl leading-7 text-[#d5e9df]">Small, consistent practice builds lasting language skills. Pick up where your learning journey begins.</p></div>
                <div className="grid size-14 place-items-center rounded-2xl bg-white/10 text-[#c6ebdc]"><GraduationCap size={30} /></div>
              </div>
              <div id="language-picker" tabIndex={-1} className="mt-8 flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-white/10 px-4 py-2 text-sm"><span className="mr-2">🇬🇧</span>English · Default</span>
                {activeLanguage ? <span className="rounded-full bg-[#d4eee2] px-4 py-2 text-sm font-bold text-[#143f43]"><span className="mr-2">{languageFlags[activeLanguage.code] ?? '🌐'}</span>{activeLanguage.name} · Learning</span> : <span className="rounded-full bg-white/10 px-4 py-2 text-sm">Choose your additional language</span>}
                <button onClick={() => setShowLanguagePicker((value) => !value)} className="rounded-full border border-white/30 px-4 py-2 text-sm font-semibold transition hover:bg-white/10">{activeLanguage ? 'Change language' : 'Choose language'}</button>
              </div>
            </section>

            
            {message && <p role="status" className="mt-5 rounded-xl bg-[#eaf5ed] px-4 py-3 text-sm text-[#28645c]">{message}</p>}

            {showLanguagePicker && <section className="mt-6 rounded-3xl border border-[#dce8df] bg-white p-6"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#398078]">Language selection</p><h2 className="mt-1 text-xl font-bold">Choose one additional language</h2></div><button onClick={() => setShowLanguagePicker(false)} className="rounded-full px-3 py-2 text-sm font-semibold text-[#526a65] hover:bg-[#f2f5ef]">Close</button></div>{loadingLearning ? <p className="mt-5 text-sm text-[#64716e]">Loading languages…</p> : <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{languages.map((language) => { const selected = active?.language_code === language.code; return <button key={language.code} onClick={() => void chooseLanguage(language.code)} disabled={busy || selected} aria-pressed={selected} className={`rounded-2xl border p-4 text-left transition disabled:opacity-60 ${selected ? 'border-[#398078] bg-[#eaf5ed]' : 'border-[#e4e9e1] bg-[#fcfdfa] hover:border-[#9ac8b6]'}`}><div className="flex items-center justify-between"><span className="text-xl">{languageFlags[language.code] ?? '🌐'}</span>{selected && <CheckCircle size={20} weight="fill" className="text-[#398078]" />}</div><p className="mt-3 font-bold">{language.name}</p><p className="text-sm text-[#75817f]">{language.native_name}</p><p className="mt-3 text-xs font-semibold text-[#28645c]">{selected ? 'Currently learning' : 'Switch language'} →</p></button>})}</div>}</section>}

            <section className="mt-8">
              <div className="mb-4 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#398078]">At a glance</p><h2 className="mt-1 text-2xl font-bold">Your learning overview</h2></div><span className="text-xs text-[#83908b]">Activity metrics appear as you learn</span></div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Daily learning goal', value: 'Not set', note: 'Goal settings are coming next', icon: Target },
                  { label: 'Completed lessons', value: String(completedLessons), note: activeLanguage ? 'Completed in your selected language' : 'Choose a language to begin', icon: CheckCircle },
                  { label: 'Learning streak', value: '—', note: 'Starts after your first lesson', icon: Flame },
                  { label: 'Learning points', value: '—', note: 'Earned through completed activities', icon: Trophy },
                ].map((metric) => <article key={metric.label} className="rounded-2xl border border-[#e5ebe4] bg-white p-5"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-[#667873]">{metric.label}</p><metric.icon size={21} className="text-[#398078]" /></div><p className="mt-4 text-2xl font-bold text-[#20383a]">{metric.value}</p><p className="mt-1 text-xs leading-5 text-[#8a9993]">{metric.note}</p></article>)}
              </div>
            </section>

            <section id="daily-goal" className="mt-6 rounded-3xl border border-[#e5ebe4] bg-white p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#eaf5ed] text-[#398078]"><Target size={23} /></span><div><h2 className="font-bold">Daily learning goal</h2><p className="text-sm text-[#7a8983]">A simple routine makes progress easier to maintain.</p></div></div><span className="rounded-full bg-[#f2f5ef] px-3 py-1.5 text-xs font-semibold text-[#74847d]">Goal setup · Upcoming</span></div>
              <div className="mt-5 rounded-2xl bg-[#f7f8f5] p-5"><p className="text-sm font-semibold">Your daily target has not been configured yet.</p><p className="mt-1 text-sm text-[#7a8983]">Daily goals will become trackable when learning activity and preference storage are implemented.</p></div>
            </section>

            <LearningHub languageCode={activeLanguage?.code ?? ''} onCompletedCountChange={setCompletedLessons} />
            {activeLanguage && <VocabularyHub languageCode={activeLanguage.code} />}

            <section id="my-languages" className="mt-10 rounded-3xl border border-[#e5ebe4] bg-white p-6 sm:p-7">
              <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#eaf5ed] text-[#398078]"><GlobeHemisphereWest size={23} /></span><div><h2 className="font-bold">My languages</h2><p className="text-sm text-[#7a8983]">English is available by default, alongside your selected language.</p></div></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="flex items-center gap-3 rounded-2xl bg-[#f7f8f5] p-4"><span className="text-2xl">🇬🇧</span><div><p className="font-bold">English</p><p className="text-xs text-[#7a8983]">Default language</p></div><span className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#398078]">Available</span></div>{activeLanguage ? <div className="flex items-center gap-3 rounded-2xl bg-[#f7f8f5] p-4"><span className="text-2xl">{languageFlags[activeLanguage.code] ?? '🌐'}</span><div><p className="font-bold">{activeLanguage.name}</p><p className="text-xs text-[#7a8983]">{activeLanguage.native_name}</p></div><span className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#398078]">Selected</span></div> : <div className="flex items-center justify-between rounded-2xl bg-[#f7f8f5] p-4"><p className="text-sm text-[#71817b]">No additional language selected.</p><button onClick={() => setShowLanguagePicker(true)} className="text-sm font-bold text-[#28645c]">Choose one</button></div>}</div>
            </section>

            <section className="mt-10 rounded-3xl border border-dashed border-[#cbd9ce] bg-[#f1f6f0] p-6"><div className="flex items-center gap-3"><ChartLineUp size={24} className="text-[#398078]" /><h2 className="font-bold">Overall learning progress</h2></div><p className="mt-2 text-sm leading-6 text-[#71817b]">Progress percentage and daily/weekly performance will be calculated from completed lessons and quiz results. These records will be added with the lesson and assessment modules, so no placeholder percentage is shown.</p></section>
            </>}
          </section>
        </div>
      )}
      <footer className="border-t border-[#e9e9df] px-6 py-8 text-center text-sm text-[#75817f]">© {new Date().getFullYear()} LinguaNest · Learn. Practice. Communicate.</footer>
    </main>
  )
}
