import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowRight, BookOpenText, CheckCircle, GlobeHemisphereWest, GraduationCap,
  LockKey, SignOut, Sparkle, UserCircle, List, X,
} from '@phosphor-icons/react'
import { supabase } from './lib/supabase'
import { LandingPage } from './components/LandingPage'
import { LearningHub } from './components/LearningHub'
import { CurriculumHub } from './components/CurriculumHub'
import { VocabularyHub } from './components/VocabularyHub'
import { ProgressAnalytics } from './components/ProgressAnalytics'
import { GamificationHub } from './components/GamificationHub'
import { AdminDashboard } from './components/AdminDashboard'
import { ProfileSettings, type LearnerPreferences } from './components/ProfileSettings'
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
  const [showAuth, setShowAuth] = useState(false)
  const [forgotPassword, setForgotPassword] = useState(false)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [profileName, setProfileName] = useState('')
  const [preferences, setPreferences] = useState<LearnerPreferences>({ preferred_level: 'beginner', autoplay_pronunciation: false })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [languages, setLanguages] = useState<Language[]>([])
  const [active, setActive] = useState<Enrolment | null>(null)
  const [selectedCourseCode, setSelectedCourseCode] = useState('en')
  const [loadingLearning, setLoadingLearning] = useState(false)
  const [showLanguagePicker, setShowLanguagePicker] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [workspace, setWorkspace] = useState<'learner' | 'admin'>('learner')
  const [activePage, setActivePage] = useState<'learning' | 'account'>('learning')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [landingMenuOpen, setLandingMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('overview')
  const [clockNow, setClockNow] = useState(Date.now())
  const userId = session?.user.id
  const expirySeconds = session?.expires_at ? Math.max(0, session.expires_at - Math.floor(clockNow / 1000)) : null
  const expiryLabel = expirySeconds === null ? 'Unavailable' : [Math.floor(expirySeconds / 3600), Math.floor((expirySeconds % 3600) / 60), expirySeconds % 60].map(value => String(value).padStart(2, '0')).join(':')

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
      setClockNow(Date.now())
      setAuthReady(true)
    }).catch((cause: unknown) => {
      if (!mounted) return
      showError(friendlyAppError(cause, 'We couldn’t restore your session. Please sign in again.'), 'auth-form', 'Sign-in form')
      setSession(null)
      setClockNow(Date.now())
      setAuthReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      setClockNow(Date.now())
      if (!nextSession) {
        setActivePage('learning')
        setMobileMenuOpen(false)
      }
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
      setMessage('')
    })
    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session || activePage !== 'learning' || workspace !== 'learner') return
    const sectionIds = ['overview', 'progress-analytics', 'gamification-hub', 'curriculum-map', 'learning-paths', 'vocabulary-area', 'my-languages']
    const sections = sectionIds.map(id => document.getElementById(id)).filter((element): element is HTMLElement => Boolean(element))
    if (!sections.length) return

    // Use section position rather than intersection ratio. Tall sections can remain
    // active while scrolling, and the final section activates at the bottom of the page.
    const updateActiveSection = () => {
      const activationLine = Math.max(150, window.innerHeight * 0.28)
      let current = sections[0]
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= activationLine) current = section
        else break
      }
      const atPageEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 12
      if (atPageEnd) current = sections[sections.length - 1]
      setActiveSection(current.id)
    }

    updateActiveSection()
    window.addEventListener('scroll', updateActiveSection, { passive: true })
    window.addEventListener('resize', updateActiveSection)
    return () => {
      window.removeEventListener('scroll', updateActiveSection)
      window.removeEventListener('resize', updateActiveSection)
    }
  }, [session, activePage, workspace, selectedCourseCode, active?.language_code])

  useEffect(() => {
    if (!session) return
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [session?.access_token, session?.expires_at])

  useEffect(() => {
    if (!userId || !supabase) {
      setSelectedCourseCode('en')
      setLanguages([])
      setActive(null)
      setProfileName('')
      setPreferences({ preferred_level: 'beginner', autoplay_pronunciation: false })
      setIsAdmin(false)
      setWorkspace('learner')
      setActivePage('learning')
      setMobileMenuOpen(false)
      return
    }
    let cancelled = false
    setLoadingLearning(true)
    async function loadLearningData() {
      try {
        const [languageResult, enrolmentResult, profileResult, roleResult] = await Promise.all([
        supabase!.from('languages').select('code,name,native_name').eq('is_active', true).neq('code', 'en').order('sort_order'),
        supabase!.from('user_languages').select('id,language_code,is_active').eq('is_active', true).neq('language_code', 'en').maybeSingle(),
        supabase!.from('profiles').select('display_name,preferred_level,autoplay_pronunciation').eq('id', userId).maybeSingle(),
        supabase!.from('user_roles').select('role').eq('user_id', userId).eq('role', 'admin').maybeSingle(),
      ])
      if (cancelled) return
      if (languageResult.error) showError(friendlyAppError(languageResult.error, 'We couldn’t load the available languages. Refresh and try again.'), 'language-picker', 'Language selection')
      else setLanguages(languageResult.data ?? [])
      if (enrolmentResult.error) showError(friendlyAppError(enrolmentResult.error, 'We couldn’t load your selected language. Refresh and try again.'), 'language-picker', 'Language selection')
      else setActive(enrolmentResult.data)
      if (profileResult.error) showError(friendlyAppError(profileResult.error, 'We couldn’t load your profile. Refresh and try again.'))
      else {
        setProfileName(profileResult.data?.display_name?.trim() || '')
        setPreferences({
          preferred_level: profileResult.data?.preferred_level ?? 'beginner',
          autoplay_pronunciation: profileResult.data?.autoplay_pronunciation ?? false,
        })
      }
      if (roleResult.error) showError(friendlyAppError(roleResult.error, 'We couldn’t verify your account permissions. Refresh and try again.'))
      else {
        const admin = roleResult.data?.role === 'admin'
        setIsAdmin(admin)
        // Keep the learner workspace as the default after refresh or session restoration.
        // Administrators can explicitly open the admin workspace from the workspace switcher.
      }
      } catch {
        if (!cancelled) showError('We couldn’t load your learning space. Check your connection and refresh the page.', 'language-picker', 'Learning space')
      } finally {
        if (!cancelled) setLoadingLearning(false)
      }
    }
    void loadLearningData()
    return () => { cancelled = true }
  }, [userId])

  const activeLanguage = useMemo(
    () => languages.find((language) => language.code === active?.language_code) ?? null,
    [languages, active],
  )
  const currentCourseCode = selectedCourseCode === 'en' || selectedCourseCode === activeLanguage?.code ? selectedCourseCode : 'en'
  const currentCourseName = currentCourseCode === 'en' ? 'English' : activeLanguage?.name ?? 'English'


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

  async function requestPasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      })
      if (error) throw error
      setMessage('If an account exists for this email, a password reset link will be sent. Check your inbox.')
    } catch (cause) {
      showError(friendlyAppError(cause, 'We couldn’t send the password reset email. Please try again.'), 'auth-form', 'Password reset')
    } finally {
      setBusy(false)
    }
  }

  async function updateRecoveredPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    if (newPassword.length < 8) {
      showError('Choose a password with at least 8 characters.', 'auth-form', 'Password reset')
      return
    }
    if (newPassword !== confirmNewPassword) {
      showError('The passwords do not match. Please try again.', 'auth-form', 'Password reset')
      return
    }
    setBusy(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      setPasswordRecovery(false)
      setNewPassword('')
      setConfirmNewPassword('')
      await supabase.auth.signOut()
      setMode('signin')
      setForgotPassword(false)
      setMessage('Your password has been updated. Sign in with your new password.')
    } catch (cause) {
      showError(friendlyAppError(cause, 'We couldn’t update your password. Request a new reset link and try again.'), 'auth-form', 'Password reset')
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
      setSelectedCourseCode(code)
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
    <main className="min-h-screen bg-[#F7F5ED] text-[#20383a]">
      <header className="sticky top-0 z-30 border-b border-[#e7ebe5] bg-[#fbfcf9]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center gap-3 font-bold tracking-tight">
            <span className="grid size-10 place-items-center rounded-2xl bg-[#176B73] text-[#d5f0e6]"><BookOpenText size={22} weight="bold" /></span>
            <span className="text-xl">LinguaNest</span>
          </a>
          {session && <div id="account-actions" tabIndex={-1} className="flex items-center gap-2 sm:gap-3"><div className="hidden rounded-xl bg-[#f0f5f0] px-3 py-2 text-right sm:block"><p className="text-[11px] font-bold uppercase tracking-wide text-[#176B73]">Session active</p><p className="font-mono text-sm font-bold tabular-nums text-[#284e49]">{expiryLabel}</p><p className="text-[10px] text-[#71817b]">Token expiry · auto-refresh enabled</p></div><span className="hidden max-w-36 truncate text-sm text-[#687875] md:inline">{profileName || session.user.email}</span><button onClick={() => setMobileMenuOpen(value => !value)} aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} className="grid size-10 place-items-center rounded-xl border border-[#d7dfd9] bg-white lg:hidden">{mobileMenuOpen ? <X size={20} /> : <List size={20} />}</button><button onClick={() => void signOut()} disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-[#d7dfd9] bg-white px-3 py-2 text-sm font-semibold hover:bg-[#f2f5ef] disabled:opacity-50 sm:px-4"><SignOut size={17} /> <span className="hidden sm:inline">Sign out</span></button></div>}
          {!session && !passwordRecovery && (showAuth ? (
            <button type="button" onClick={() => { setShowAuth(false); setForgotPassword(false); setMessage('') }} className="rounded-full border border-[#d7dfd9] bg-white px-4 py-2 text-sm font-bold text-[#176B73] hover:bg-[#f2f5ef]">Back to home</button>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <nav aria-label="Main navigation" className="hidden items-center gap-5 text-sm font-semibold text-[#52665f] lg:flex">
                <a href="#languages" className="hover:text-[#176B73]">Languages</a>
                <a href="#how-it-works" className="hover:text-[#176B73]">How it works</a>
                <a href="#learning-path" className="hover:text-[#176B73]">Learning path</a>
                <a href="#practice" className="hover:text-[#176B73]">Features</a>
              </nav>
              <button type="button" onClick={() => { setMode('signin'); setShowAuth(true); setLandingMenuOpen(false) }} className="rounded-full px-3 py-2 text-sm font-bold text-[#176B73] hover:bg-[#edf4ed] sm:px-4">Sign in</button>
              <button type="button" onClick={() => setLandingMenuOpen(value => !value)} aria-label={landingMenuOpen ? 'Close site navigation' : 'Open site navigation'} aria-expanded={landingMenuOpen} aria-controls="landing-mobile-navigation" className="grid size-10 place-items-center rounded-xl border border-[#d7dfd9] bg-white text-[#176B73] lg:hidden">{landingMenuOpen ? <X size={20} /> : <List size={20} />}</button>
              <button type="button" onClick={() => { setMode('signup'); setShowAuth(true) }} className="ln-primary-action rounded-full px-4 py-2.5 text-sm font-extrabold shadow-sm sm:px-5">Get started</button>
            </div>
          ))}
        </div>
        {!session && !showAuth && landingMenuOpen && (
          <nav id="landing-mobile-navigation" aria-label="Mobile navigation" className="border-t border-[#e7ebe5] bg-[#fbfcf9] px-5 py-3 shadow-lg lg:hidden">
            <div className="mx-auto grid max-w-7xl gap-1">
              {[
                ['Languages', '#languages'],
                ['How it works', '#how-it-works'],
                ['Learning path', '#learning-path'],
                ['Features', '#practice'],
                ['Why LinguaNest', '#why-linguanest'],
              ].map(([label, href]) => (
                <a key={href} href={href} onClick={() => setLandingMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-[#405d54] transition hover:bg-[#edf4ed] hover:text-[#176B73]">{label}</a>
              ))}
              <button type="button" onClick={() => { setMode('signup'); setShowAuth(true); setLandingMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="ln-primary-action mt-2 rounded-full px-5 py-3 text-sm font-extrabold">Get started <ArrowRight size={16} className="ml-1 inline" /></button>
            </div>
          </nav>
        )}
      </header>

      {passwordRecovery ? (
        <section className="mx-auto max-w-lg px-6 py-16">
          <div className="rounded-[2rem] border border-[#e7e7dd] bg-white p-7 shadow-[0_24px_80px_-35px_rgba(20,63,67,0.3)] sm:p-9">
            <div className="mb-7"><h1 className="text-2xl font-bold">Set a new password</h1><p className="mt-2 text-sm text-[#75817f]">Choose a new password for your LinguaNest account.</p></div>
            <form id="auth-form" tabIndex={-1} onSubmit={(event) => void updateRecoveredPassword(event)} className="space-y-4">
              <label className="block text-sm font-semibold">New password<input required minLength={8} type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#176B73] focus:ring-2 focus:ring-[#176B73]/15" placeholder="At least 8 characters" /></label>
              <label className="block text-sm font-semibold">Confirm new password<input required minLength={8} type="password" value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#176B73] focus:ring-2 focus:ring-[#176B73]/15" placeholder="Enter the password again" /></label>
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#176B73] px-6 py-4 font-bold text-white transition hover:bg-[#125860] disabled:cursor-not-allowed disabled:opacity-60 ln-primary-action">{busy ? 'Please wait…' : 'Update password'} <ArrowRight size={18} /></button>
            </form>
          </div>
        </section>
      ) : !session && !showAuth ? (
        <LandingPage onGetStarted={() => { setMode('signup'); setShowAuth(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }} onSignIn={() => { setMode('signin'); setShowAuth(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
      ) : !session ? (
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-8 md:grid-cols-[1fr_0.85fr] md:pt-16">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d5e6dc] bg-white px-4 py-2 text-sm font-semibold text-[#176B73]"><Sparkle size={16} weight="fill" /> Your next language starts here</div>
            <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl">A new language.<br /><span className="text-[#176B73]">A wider world.</span></h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#52616b]">Create your learning account, choose a language, and build practical communication skills one lesson at a time.</p>
            <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold text-[#52616b]"><span className="rounded-full bg-white px-4 py-2">Guided lessons</span><span className="rounded-full bg-white px-4 py-2">Useful vocabulary</span><span className="rounded-full bg-white px-4 py-2">Progress tracking</span></div>
          </div>
          <section className="rounded-[2rem] border border-[#e7e7dd] bg-white p-7 shadow-[0_24px_80px_-35px_rgba(20,63,67,0.3)] sm:p-9">
            <div className="mb-7 flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[#e4f3eb] text-[#176B73]"><LockKey size={25} /></span><div><h2 className="text-2xl font-bold">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h2><p className="mt-1 text-sm text-[#75817f]">{mode === 'signup' ? 'Start your language-learning journey' : 'Sign in to continue learning'}</p></div></div>
            {forgotPassword ? (
              <form id="auth-form" tabIndex={-1} onSubmit={(event) => void requestPasswordReset(event)} className="space-y-4">
                <label className="block text-sm font-semibold">Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#176B73] focus:ring-2 focus:ring-[#176B73]/15" placeholder="you@example.com" /></label>
                {message && <p role="status" className="rounded-xl bg-[#eaf5ed] px-4 py-3 text-sm text-[#176B73]">{message}</p>}
                <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#176B73] px-6 py-4 font-bold text-white transition hover:bg-[#125860] disabled:cursor-not-allowed disabled:opacity-60 ln-primary-action">{busy ? 'Please wait…' : 'Send reset link'} <ArrowRight size={18} /></button>
                <button type="button" className="w-full text-center text-sm font-bold text-[#176B73] underline-offset-4 hover:underline" onClick={() => { setForgotPassword(false); setMessage('') }}>Back to sign in</button>
              </form>
            ) : (
              <>
                <form id="auth-form" tabIndex={-1} onSubmit={(event) => void handleAuth(event)} className="space-y-4">
                  {mode === 'signup' && <label className="block text-sm font-semibold">Display name<input required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#176B73] focus:ring-2 focus:ring-[#176B73]/15" placeholder="Your name" /></label>}
                  <label className="block text-sm font-semibold">Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#176B73] focus:ring-2 focus:ring-[#176B73]/15" placeholder="you@example.com" /></label>
                  <label className="block text-sm font-semibold">Password<input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-[#fcfcfa] px-4 py-3 font-normal outline-none transition focus:border-[#176B73] focus:ring-2 focus:ring-[#176B73]/15" placeholder="At least 8 characters" /></label>
                  {mode === 'signin' && <button type="button" className="text-sm font-semibold text-[#176B73] underline-offset-4 hover:underline" onClick={() => { setForgotPassword(true); setMessage('') }}>Forgot password?</button>}
                  {message && <p role="status" className="rounded-xl bg-[#eaf5ed] px-4 py-3 text-sm text-[#176B73]">{message}</p>}
                  <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#176B73] px-6 py-4 font-bold text-white transition hover:bg-[#125860] disabled:cursor-not-allowed disabled:opacity-60 ln-primary-action">{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={18} /></button>
                </form>
                <p className="mt-6 text-center text-sm text-[#64716e]">{mode === 'signup' ? 'Already have an account?' : 'New to LinguaNest?'} <button className="font-bold text-[#176B73] underline-offset-4 hover:underline" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setMessage('') }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p>
              </>
            )}
          </section>
        </section>
      ) : (
        <div className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 lg:py-10">
          <aside className={`fixed left-4 top-20 z-40 max-h-[calc(100vh-6rem)] w-[min(19rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl shadow-[0_18px_50px_-24px_rgba(20,63,67,0.38)] transition-all duration-200 ease-out lg:left-0 lg:top-[88px] lg:h-[calc(100vh-104px)] lg:max-h-none lg:w-[248px] lg:rounded-none lg:shadow-none lg:pl-4 lg:pr-3 ${mobileMenuOpen ? 'block translate-x-0 scale-100 opacity-100' : 'hidden -translate-x-2 scale-[0.985] opacity-0 lg:block lg:translate-x-0 lg:scale-100 lg:opacity-100'}`}>
            <div className="rounded-2xl border border-[#d4dfd7] bg-white p-3 lg:rounded-2xl lg:border lg:border-[#d4dfd7] lg:bg-white/95 lg:p-3 lg:shadow-[0_8px_28px_-20px_rgba(20,63,67,0.3)]">
              <p className="mb-3 px-3 pt-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8a9993]">Workspace</p>
              <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                {isAdmin && <>
                  <button onClick={() => { setWorkspace('admin'); setActivePage('learning'); setMobileMenuOpen(false) }} className={`rounded-xl px-4 py-3 text-left text-sm font-semibold ${workspace === 'admin' && activePage === 'learning' ? 'bg-[#eaf5ed] text-[#176B73]' : 'text-[#526a65] hover:bg-[#f5f7f3]'}`}>Admin content</button>
                  <button onClick={() => { setWorkspace('learner'); setActivePage('learning'); setMobileMenuOpen(false) }} className="rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#526a65] hover:bg-[#f5f7f3]">Learner view</button>
                </>}
                {activePage === 'learning' && workspace === 'learner' ? [['Overview', '#overview'], ['Progress analytics', '#progress-analytics'], ['Learning rewards', '#gamification-hub'], currentCourseCode === 'en' ? ['Learning paths', '#learning-paths'] : ['Curriculum map', '#curriculum-map'], ['Vocabulary', '#vocabulary-area'], ['My languages', '#my-languages']].map(([label, href]) => { const sectionId = href.slice(1); const isActive = activeSection === sectionId; return <a key={href} href={href} aria-current={isActive ? 'location' : undefined} onClick={() => { setActiveSection(sectionId); setMobileMenuOpen(false) }} className={`origin-left rounded-xl border px-4 py-3 text-sm transition-all duration-200 ${isActive ? 'translate-x-1 scale-[1.035] border-[#a8cbbb] bg-[#e5f2e9] font-bold text-[#123f3b] shadow-[0_5px_14px_-10px_rgba(20,63,67,0.55)]' : 'border-transparent font-semibold text-[#344f4a] hover:translate-x-1 hover:scale-[1.015] hover:border-[#e1e9e2] hover:bg-[#f3f7f2] hover:text-[#176B73]'}`}>{isActive && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#176B73] align-middle" />}{label}</a> }) : null}
                <button onClick={() => { setActivePage('account'); setWorkspace('learner'); setMobileMenuOpen(false) }} aria-current={activePage === 'account' ? 'page' : undefined} className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-left text-sm transition-all duration-200 ${activePage === 'account' ? 'translate-x-1 scale-[1.035] border-[#a8cbbb] bg-[#e5f2e9] font-bold text-[#123f3b]' : 'border-transparent font-semibold text-[#344f4a] hover:translate-x-1 hover:bg-[#f3f7f2]'}`}><UserCircle size={18} /> Account settings</button>
                {activePage === 'account' && <button onClick={() => { setActivePage('learning'); setMobileMenuOpen(false) }} className="rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#526a65] hover:bg-[#f5f7f3]">Back to learning</button>}
              </nav>
              {activePage === 'learning' && workspace === 'learner' && <div className="mt-4 hidden rounded-2xl border border-[#e2e9e1] bg-white p-4 lg:block"><p className="text-xs font-bold uppercase tracking-wider text-[#8a9993]">Your courses</p><button onClick={() => setSelectedCourseCode('en')} className={`mt-3 flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm font-semibold ${currentCourseCode === 'en' ? 'bg-[#eaf5ed] text-[#176B73]' : 'text-[#526a65]'}`}><span>🇬🇧</span> English <span className="ml-auto text-xs">Default</span></button>{activeLanguage && <button onClick={() => setSelectedCourseCode(activeLanguage.code)} className={`mt-2 flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm font-semibold ${currentCourseCode === activeLanguage.code ? 'bg-[#eaf5ed] text-[#176B73]' : 'text-[#526a65]'}`}><span>{languageFlags[activeLanguage.code] ?? '🌐'}</span>{activeLanguage.name}<span className="ml-auto text-xs">Additional</span></button>}</div>}
            </div>
            {session && <div className="mt-4 rounded-2xl border border-[#e2e9e1] bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-[#8a9993]">Current session</p><span className="size-2 rounded-full bg-[#176B73]" /></div><p className="mt-2 text-sm font-semibold text-[#284e49]">Authenticated</p><p className="mt-1 text-xs text-[#71817b]">Access token expires in</p><p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#176B73]">{expiryLabel}</p><p className="mt-2 text-[11px] leading-4 text-[#8a9993]">Supabase refreshes the token automatically while the session remains valid.</p></div>}
          </aside>

          <section className="min-w-0 lg:ml-[260px]">
            {activePage === 'account' ? <ProfileSettings session={session} displayName={profileName} preferences={preferences} onProfileUpdated={setProfileName} onPreferencesUpdated={setPreferences} /> : isAdmin && workspace === 'admin' ? <AdminDashboard /> : <>
            <section id="overview" className="overflow-hidden rounded-[2rem] bg-[#176B73] p-7 text-white sm:p-10">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b6ded0]">Your learning space</p><h1 className="mt-3 text-3xl font-bold sm:text-4xl">Welcome back{profileName ? `, ${profileName}` : ''}.</h1><p className="mt-3 max-w-2xl leading-7 text-[#d5e9df]">Small, consistent practice builds lasting language skills. Pick up where your learning journey begins.</p></div>
                <div className="grid size-14 place-items-center rounded-2xl bg-white/10 text-[#c6ebdc]"><GraduationCap size={30} /></div>
              </div>
              <div id="language-picker" tabIndex={-1} className="mt-8 flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-white/10 px-4 py-2 text-sm"><span className="mr-2">🇬🇧</span>English · Default course</span>
                {activeLanguage ? <span className="rounded-full bg-[#d4eee2] px-4 py-2 text-sm font-bold text-[#176B73]"><span className="mr-2">{languageFlags[activeLanguage.code] ?? '🌐'}</span>{activeLanguage.name} · Additional course</span> : <span className="rounded-full bg-white/10 px-4 py-2 text-sm">Choose one additional language</span>}
                <button onClick={() => setShowLanguagePicker((value) => !value)} className="rounded-full border border-white/30 px-4 py-2 text-sm font-semibold transition hover:bg-white/10">{activeLanguage ? 'Change language' : 'Choose language'}</button>
              </div>
            </section>

            
            {message && <p role="status" className="mt-5 rounded-xl bg-[#eaf5ed] px-4 py-3 text-sm text-[#176B73]">{message}</p>}

            {showLanguagePicker && <section className="mt-6 rounded-3xl border border-[#dce8df] bg-white p-6"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#176B73]">Language selection</p><h2 className="mt-1 text-xl font-bold">Choose one additional language</h2></div><button onClick={() => setShowLanguagePicker(false)} className="rounded-full px-3 py-2 text-sm font-semibold text-[#526a65] hover:bg-[#f2f5ef]">Close</button></div>{loadingLearning ? <p className="mt-5 text-sm text-[#64716e]">Loading languages…</p> : <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{languages.map((language) => { const selected = active?.language_code === language.code; return <button key={language.code} onClick={() => void chooseLanguage(language.code)} disabled={busy || selected} aria-pressed={selected} className={`rounded-2xl border p-4 text-left transition disabled:opacity-60 ${selected ? 'border-[#176B73] bg-[#eaf5ed]' : 'border-[#e4e9e1] bg-[#fcfdfa] hover:border-[#9ac8b6]'}`}><div className="flex items-center justify-between"><span className="text-xl">{languageFlags[language.code] ?? '🌐'}</span>{selected && <CheckCircle size={20} weight="fill" className="text-[#176B73]" />}</div><p className="mt-3 font-bold">{language.name}</p><p className="text-sm text-[#75817f]">{language.native_name}</p><p className="mt-3 text-xs font-semibold text-[#176B73]">{selected ? 'Currently learning' : 'Switch language'} →</p></button>})}</div>}</section>}

            <section className="mt-8 rounded-3xl border border-[#dce8df] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#176B73]">Selected learning course</p><h2 className="mt-1 text-xl font-bold">{currentCourseName}</h2><p className="mt-1 text-sm text-[#71817b]">Progress, vocabulary and rewards are stored separately for each course.</p></div><div className="flex flex-wrap gap-2"><button onClick={() => setSelectedCourseCode('en')} aria-pressed={currentCourseCode === 'en'} className={`rounded-full px-4 py-2 text-sm font-semibold ${currentCourseCode === 'en' ? 'bg-[#176B73] text-white' : 'border border-[#d7dfd9] text-[#526a65]'}`}>🇬🇧 English</button>{activeLanguage && <button onClick={() => setSelectedCourseCode(activeLanguage.code)} aria-pressed={currentCourseCode === activeLanguage.code} className={`rounded-full px-4 py-2 text-sm font-semibold ${currentCourseCode === activeLanguage.code ? 'bg-[#176B73] text-white' : 'border border-[#d7dfd9] text-[#526a65]'}`}>{languageFlags[activeLanguage.code] ?? '🌐'} {activeLanguage.name}</button>}</div></div></section>

            <div className="mt-8 border-t border-[#d5dfd7] pt-8"><ProgressAnalytics languageCode={currentCourseCode} /></div>

            <div className="mt-8 border-t border-[#d5dfd7] pt-8"><GamificationHub languageCode={currentCourseCode} /></div>

            <div className="mt-8 border-t border-[#d5dfd7] pt-8">
              {currentCourseCode === 'en' ? (
                <LearningHub languageCode={currentCourseCode} preferredLevel={preferences.preferred_level} autoplayPronunciation={preferences.autoplay_pronunciation} />
              ) : (
                <CurriculumHub languageCode={currentCourseCode} />
              )}
              <VocabularyHub languageCode={currentCourseCode} preferredLevel={preferences.preferred_level} autoplayPronunciation={preferences.autoplay_pronunciation} />
            </div>

            <section id="my-languages" className="mt-10 rounded-3xl border border-[#e5ebe4] bg-white p-6 sm:p-7">
              <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#eaf5ed] text-[#176B73]"><GlobeHemisphereWest size={23} /></span><div><h2 className="font-bold">My languages</h2><p className="text-sm text-[#7a8983]">English is available by default, alongside your selected language.</p></div></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="flex items-center gap-3 rounded-2xl bg-[#f7f8f5] p-4"><span className="text-2xl">🇬🇧</span><div><p className="font-bold">English</p><p className="text-xs text-[#7a8983]">Default language</p></div><span className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#176B73]">Available</span></div>{activeLanguage ? <div className="flex items-center gap-3 rounded-2xl bg-[#f7f8f5] p-4"><span className="text-2xl">{languageFlags[activeLanguage.code] ?? '🌐'}</span><div><p className="font-bold">{activeLanguage.name}</p><p className="text-xs text-[#7a8983]">{activeLanguage.native_name}</p></div><span className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#176B73]">Selected</span></div> : <div className="flex items-center justify-between rounded-2xl bg-[#f7f8f5] p-4"><p className="text-sm text-[#71817b]">No additional language selected.</p><button onClick={() => setShowLanguagePicker(true)} className="text-sm font-bold text-[#176B73]">Choose one</button></div>}</div>
            </section>


            </>}
          </section>
        </div>
      )}
      <footer className="border-t border-[#e9e9df] px-6 py-8 text-center text-sm text-[#75817f]">© {new Date().getFullYear()} LinguaNest · Learn. Practice. Communicate.</footer>
    </main>
  )
}
