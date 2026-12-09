import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowRightIcon as ArrowRight, BookOpenTextIcon as BookOpenText, CheckCircleIcon as CheckCircle, GlobeHemisphereWestIcon as GlobeHemisphereWest, GraduationCapIcon as GraduationCap,
  LockKeyIcon as LockKey, SignOutIcon as SignOut, SparkleIcon as Sparkle, UserCircleIcon as UserCircle, ListIcon as List, XIcon as X,
} from '@phosphor-icons/react'
import { supabase } from './lib/supabase'
import { LandingPage } from './components/LandingPage'
import { LanguageTransition } from './components/LanguageTransition'
import { LearningHub } from './components/LearningHub'
import { LearningInsights } from './components/LearningInsights'
import { ReviewCenter } from './components/ReviewCenter'
import { CurriculumHub } from './components/CurriculumHub'
import { VocabularyHub } from './components/VocabularyHub'
import { ProgressAnalytics } from './components/ProgressAnalytics'
import { GamificationHub } from './components/GamificationHub'
import { AdminDashboard } from './components/AdminDashboard'
import { ProfileSettings, type LearnerPreferences } from './components/ProfileSettings'
import { LearnerFeedbackCenter } from './components/LearnerFeedbackCenter'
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
  ta: '🇮🇳', hi: '🇮🇳', zh: '🇨🇳', ar: '🇸🇦',
}


export default function App() {
  const { showError } = useToast()
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup'>(() => new URLSearchParams(window.location.search).get('audience') === 'admin' || new URLSearchParams(window.location.search).get('auth') === 'signin' ? 'signin' : 'signup')
  const [authAudience, setAuthAudience] = useState<'student' | 'admin'>(() => new URLSearchParams(window.location.search).get('audience') === 'admin' ? 'admin' : 'student')
  const [showAuth, setShowAuth] = useState(() => new URLSearchParams(window.location.search).get('auth') === 'signin')
  const [forgotPassword, setForgotPassword] = useState(false)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [age, setAge] = useState('')
  const [mobileNumber, setMobileNumber] = useState('')
  const [profileName, setProfileName] = useState('')
  const [profileAge, setProfileAge] = useState<number | null>(null)
  const [profileMobile, setProfileMobile] = useState('')
  const [preferences, setPreferences] = useState<LearnerPreferences>({ preferred_level: 'beginner', autoplay_pronunciation: false })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [languages, setLanguages] = useState<Language[]>([])
  const [active, setActive] = useState<Enrolment | null>(null)
  const [selectedCourseCode, setSelectedCourseCode] = useState('en')
  const [loadingLearning, setLoadingLearning] = useState(false)
  const [roleVerifiedUserId, setRoleVerifiedUserId] = useState<string | null>(null)
  const [showLanguagePicker, setShowLanguagePicker] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [workspace, setWorkspace] = useState<'learner' | 'admin'>('learner')
  const [activePage, setActivePage] = useState<'learning' | 'account'>('learning')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [landingMenuOpen, setLandingMenuOpen] = useState(false)
  const [languageTransition, setLanguageTransition] = useState<'short' | null>(null)
  const [introFinished, setIntroFinished] = useState(false)
  const [activeSection, setActiveSection] = useState('overview')
  const [clockNow, setClockNow] = useState(Date.now())
  const [headerVisible, setHeaderVisible] = useState(true)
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
    if (authReady && session) setIntroFinished(true)
  }, [authReady, session])

  useEffect(() => {
    let previousY = window.scrollY
    let frame = 0
    const handleScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const currentY = window.scrollY
        const delta = currentY - previousY
        if (currentY <= 12) setHeaderVisible(true)
        else if (Math.abs(delta) >= 5) setHeaderVisible(delta < 0)
        previousY = currentY
      })
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  useEffect(() => {
    if (!session || activePage !== 'learning' || workspace !== 'learner') return
    const sectionIds = ['overview', 'progress-analytics', 'learning-insights', 'gamification-hub', 'review-center', 'curriculum-map', 'learning-paths', 'vocabulary-area', 'my-languages', 'my-issue-reports']
    let frame = 0

    // Resolve section nodes on every pass: curriculum and lesson sections can be
    // replaced after async loading, so cached DOM references can become detached.
    const updateActiveSection = () => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const sections = sectionIds
          .map(id => document.getElementById(id))
          .filter((element): element is HTMLElement => Boolean(element))
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        if (!sections.length) return

        const activationLine = Math.min(window.innerHeight - 1, Math.max(150, window.innerHeight * 0.28))
        let current: HTMLElement | undefined

        // Prefer the section actually underneath the scroll-spy line. This also
        // handles nested content inside LearningHub instead of relying only on
        // section start positions.
        const contentXs = window.innerWidth >= 1024
          ? [0.56, 0.68, 0.82].map(ratio => Math.min(window.innerWidth - 1, window.innerWidth * ratio))
          : [0.5, 0.82].map(ratio => Math.min(window.innerWidth - 1, window.innerWidth * ratio))
        for (const x of contentXs) {
          for (const target of document.elementsFromPoint(x, activationLine)) {
            let node = target instanceof HTMLElement ? target : target.parentElement
            while (node && node !== document.body) {
              if (sectionIds.includes(node.id)) {
                current = node
                break
              }
              node = node.parentElement
            }
            if (current) break
          }
          if (current) break
        }

        // Fall back to the latest section whose top has crossed the activation
        // line when the line happens to land in a gap between sections.
        if (!current) {
          current = sections[0]
          for (const section of sections) {
            if (section.getBoundingClientRect().top <= activationLine) current = section
          }
        }

        const atPageEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 12
        if (atPageEnd) current = sections[sections.length - 1]
        setActiveSection(previous => previous === current!.id ? previous : current!.id)
      })
    }

    updateActiveSection()
    window.addEventListener('scroll', updateActiveSection, { passive: true })
    window.addEventListener('resize', updateActiveSection)
    window.addEventListener('hashchange', updateActiveSection)

    // Sections such as Learning paths may appear after their data finishes
    // loading. Re-run the scroll spy when React inserts or replaces them.
    const contentObserver = new MutationObserver(updateActiveSection)
    const mainContent = document.querySelector('main')
    if (mainContent) contentObserver.observe(mainContent, { childList: true, subtree: true })

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      contentObserver.disconnect()
      window.removeEventListener('scroll', updateActiveSection)
      window.removeEventListener('resize', updateActiveSection)
      window.removeEventListener('hashchange', updateActiveSection)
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
      setRoleVerifiedUserId(null)
      setProfileAge(null)
      setProfileMobile('')
      setPreferences({ preferred_level: 'beginner', autoplay_pronunciation: false })
      setIsAdmin(false)
      setWorkspace('learner')
      setActivePage('learning')
      setMobileMenuOpen(false)
      return
    }
    let cancelled = false
    setRoleVerifiedUserId(null)
    setLoadingLearning(true)
    async function loadLearningData() {
      try {
        const [languageResult, enrolmentResult, profileResult, roleResult] = await Promise.all([
        supabase!.from('languages').select('code,name,native_name').eq('is_active', true).neq('code', 'en').order('sort_order'),
        supabase!.from('user_languages').select('id,language_code,is_active').eq('is_active', true).neq('language_code', 'en').maybeSingle(),
        supabase!.from('profiles').select('display_name,age,mobile_number,preferred_level,autoplay_pronunciation').eq('id', userId).maybeSingle(),
        supabase!.from('user_roles').select('role').eq('user_id', userId),
      ])
      if (cancelled) return
      if (languageResult.error) showError(friendlyAppError(languageResult.error, 'We couldn’t load the available languages. Refresh and try again.'), 'language-picker', 'Language selection')
      else setLanguages(languageResult.data ?? [])
      if (enrolmentResult.error) showError(friendlyAppError(enrolmentResult.error, 'We couldn’t load your selected language. Refresh and try again.'), 'language-picker', 'Language selection')
      else setActive(enrolmentResult.data)
      if (profileResult.error) showError(friendlyAppError(profileResult.error, 'We couldn’t load your profile. Refresh and try again.'))
      else {
        setProfileName(profileResult.data?.display_name?.trim() || '')
        setProfileAge(profileResult.data?.age ?? null)
        setProfileMobile(profileResult.data?.mobile_number ?? '')
        setPreferences({
          preferred_level: profileResult.data?.preferred_level ?? 'beginner',
          autoplay_pronunciation: profileResult.data?.autoplay_pronunciation ?? false,
        })
      }
      if (roleResult.error) {
        showError(friendlyAppError(roleResult.error, 'We couldn’t verify your account permissions. Sign in again.'))
        await supabase!.auth.signOut()
      } else {
        const roles = roleResult.data ?? []
        const admin = roles.some((entry) => entry.role === 'admin')
        const learner = roles.some((entry) => entry.role === 'learner')
        if (roles.length !== 1 || (!admin && !learner)) {
          showError('This account has no valid LinguaNest role. Contact the administrator.', 'auth-form', 'Account access')
          await supabase!.auth.signOut()
          return
        }
        setIsAdmin(admin)
        setWorkspace(admin ? 'admin' : 'learner')
        setRoleVerifiedUserId(userId ?? null)
      }
      } catch {
        if (!cancelled) {
          showError('We couldn’t load your learning space. Check your connection and sign in again.', 'language-picker', 'Learning space')
          await supabase!.auth.signOut()
        }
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


  function openAuth(nextMode: 'signin' | 'signup', audience: 'student' | 'admin' = 'student') {
    setMode(nextMode)
    setAuthAudience(audience)
    setAge('')
    setMobileNumber('')
    setShowAuth(true)
    setForgotPassword(false)
    setMessage('')
    setLandingMenuOpen(false)
    setLanguageTransition('short')
    const url = new URL(window.location.href)
    url.searchParams.set('auth', nextMode)
    url.searchParams.set('audience', audience)
    window.history.replaceState({}, '', url)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function closeAuth() {
    setShowAuth(false)
    setForgotPassword(false)
    setMessage('')
    setLanguageTransition('short')
    const url = new URL(window.location.href)
    url.searchParams.delete('auth')
    url.searchParams.delete('audience')
    window.history.replaceState({}, '', url)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    try {
      if (mode === 'signup') {
        if (authAudience !== 'student') throw new Error('Administrator accounts are provisioned privately. Public administrator registration is disabled.')
        const normalizedMobile = mobileNumber.trim().replace(/[\s()-]/g, '')
        if (!/^\+[1-9][0-9]{7,14}$/.test(normalizedMobile)) throw new Error('Enter a valid mobile number with country code, such as +919876543210.')
        const parsedAge = Number(age)
        if (!Number.isInteger(parsedAge) || parsedAge < 5 || parsedAge > 120) throw new Error('Enter an age between 5 and 120.')
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { display_name: displayName.trim(), age: parsedAge, mobile_number: normalizedMobile } },
        })
        if (authError) throw authError
        if (!data.session) setMessage('Student account created. Check your email for the confirmation link, then sign in.')
        else setMessage('Your student account is ready. Choose your learning language below.')
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
        if (authError) throw authError
        const { data: roleRows, error: roleError } = await supabase.from('user_roles').select('role').eq('user_id', data.user.id)
        if (roleError) throw roleError
        const roles = roleRows ?? []
        const allowed = roles.length === 1 && roles[0].role === (authAudience === 'admin' ? 'admin' : 'learner')
        if (!allowed) {
          await supabase.auth.signOut()
          throw new Error(authAudience === 'admin' ? 'This account is not authorized for administrator access.' : 'This is an administrator account. Use the administrator login instead.')
        }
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
    return <main className="grid min-h-screen place-items-center bg-[#F5F3FF] p-6"><section className="max-w-lg border-2 border-[#1E1B4B] bg-white p-8 shadow-[8px_8px_0_0_#1E1B4B]"><h1 className="font-display text-2xl font-semibold text-[#1E1B4B]">Connect LinguaNest to Supabase</h1><p className="mt-3 leading-7 text-[#4C477A]">Add the project URL and publishable key to <code>apps/web/.env.local</code>, then restart the Vite development server.</p><p className="mt-4 text-sm text-[#4C477A]">Required: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.</p></section></main>
  }

  if (!authReady) return <main className="grid min-h-screen place-items-center bg-[#F5F3FF] font-semibold text-[#4C477A]">Loading your learning space…</main>
  if (session && roleVerifiedUserId !== session.user.id) return <main className="grid min-h-screen place-items-center bg-[#F5F3FF] font-semibold text-[#4C477A]">Verifying account permissions…</main>

  return (
    <main className="min-h-screen bg-[#F5F3FF] text-[#1E1B4B]">
      <header className={`sticky top-0 z-30 border-b-2 border-[#1E1B4B] bg-white transition-transform duration-300 ease-out ${headerVisible || mobileMenuOpen || landingMenuOpen ? 'translate-y-0' : '-translate-y-full'}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center gap-3 font-extrabold tracking-tight text-[#1E1B4B]">
            <span className="grid size-10 place-items-center border-2 border-[#1E1B4B] bg-[#834DFB] text-white"><BookOpenText size={20} weight="bold" /></span>
            <span className="font-display text-xl font-semibold">LinguaNest</span>
          </a>
          {session && <div id="account-actions" tabIndex={-1} className="flex items-center gap-2 sm:gap-3"><div className="hidden border border-[#D4CCF7] bg-[#F5F3FF] px-3 py-1.5 text-right sm:block"><p className="text-[10px] font-extrabold uppercase tracking-wider text-[#834DFB]">Session active</p><p className="font-mono text-xs font-bold tabular-nums text-[#1E1B4B]">{expiryLabel}</p></div><span className="hidden max-w-36 truncate text-sm font-semibold text-[#4C477A] md:inline">{profileName || session.user.email}</span><button onClick={() => setMobileMenuOpen(value => !value)} aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} className="grid size-10 place-items-center border-2 border-[#1E1B4B] bg-white text-[#1E1B4B] lg:hidden">{mobileMenuOpen ? <X size={20} /> : <List size={20} />}</button><button onClick={() => void signOut()} disabled={busy} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-3 py-2 text-sm font-bold text-[#1E1B4B] hover:bg-[#ECE8FF] disabled:opacity-50 sm:px-4"><SignOut size={17} /> <span className="hidden sm:inline">Sign out</span></button></div>}
          {!session && !passwordRecovery && (showAuth ? (
            <button type="button" onClick={closeAuth} className="border-2 border-[#1E1B4B] bg-white px-4 py-2 text-sm font-bold text-[#1E1B4B] hover:bg-[#ECE8FF]">Back to home</button>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-bold text-[#4C477A] lg:flex">
                <a href="#languages" className="hover:text-[#834DFB]">Languages</a>
                <a href="#how-it-works" className="hover:text-[#834DFB]">How it works</a>
                <a href="#learning-path" className="hover:text-[#834DFB]">Learning path</a>
                <a href="#practice" className="hover:text-[#834DFB]">Practice</a>
              </nav>
              <button type="button" onClick={() => openAuth('signin', 'student')} className="hidden px-3 py-2 text-sm font-bold text-[#1E1B4B] hover:text-[#834DFB] sm:inline-flex sm:px-4">Student sign in</button>
              <button type="button" onClick={() => openAuth('signin', 'admin')} className="hidden px-3 py-2 text-sm font-bold text-[#4C477A] hover:text-[#834DFB] sm:inline-flex">Admin</button>
              <button type="button" onClick={() => setLandingMenuOpen(value => !value)} aria-label={landingMenuOpen ? 'Close site navigation' : 'Open site navigation'} aria-expanded={landingMenuOpen} aria-controls="landing-mobile-navigation" className="grid size-10 place-items-center border-2 border-[#1E1B4B] bg-white text-[#1E1B4B] lg:hidden">{landingMenuOpen ? <X size={20} /> : <List size={20} />}</button>
              <button type="button" onClick={() => openAuth('signup', 'student')} className="ln-primary-action px-4 py-2.5 text-sm font-extrabold uppercase tracking-wider sm:px-5">Student registration</button>
            </div>
          ))}
        </div>
        {!session && !showAuth && landingMenuOpen && (
          <nav id="landing-mobile-navigation" aria-label="Mobile navigation" className="border-t-2 border-[#1E1B4B] bg-white px-5 py-4 lg:hidden">
            <div className="mx-auto grid max-w-7xl gap-1">
              {[
                ['Languages', '#languages'],
                ['How it works', '#how-it-works'],
                ['Learning path', '#learning-path'],
                ['Practice', '#practice'],
                ['Why LinguaNest', '#why-linguanest'],
              ].map(([label, href]) => (
                <a key={href} href={href} onClick={() => setLandingMenuOpen(false)} className="border border-transparent px-4 py-3 text-sm font-bold text-[#1E1B4B] transition hover:border-[#D4CCF7] hover:bg-[#F5F3FF] hover:text-[#834DFB]">{label}</a>
              ))}
              <button type="button" onClick={() => openAuth('signin', 'student')} className="border border-[#1E1B4B] px-4 py-3 text-left text-sm font-bold text-[#1E1B4B]">Student sign in</button>
              <button type="button" onClick={() => openAuth('signin', 'admin')} className="border border-[#1E1B4B] px-4 py-3 text-left text-sm font-bold text-[#1E1B4B]">Administrator sign in</button>
              <button type="button" onClick={() => openAuth('signup', 'student')} className="ln-primary-action mt-2 px-5 py-3 text-sm font-extrabold uppercase tracking-wider">Student registration <ArrowRight size={16} className="ml-1 inline" /></button>
            </div>
          </nav>
        )}
      </header>

      {passwordRecovery ? (
        <section className="mx-auto max-w-lg px-6 py-16">
          <div className="border-2 border-[#1E1B4B] bg-white p-7 shadow-[8px_8px_0_0_#1E1B4B] sm:p-9">
            <div className="mb-7"><h1 className="font-display text-2xl font-semibold text-[#1E1B4B]">Set a new password</h1><p className="mt-2 text-sm text-[#4C477A]">Choose a new password for your LinguaNest account.</p></div>
            <form id="auth-form" tabIndex={-1} onSubmit={(event) => void updateRecoveredPassword(event)} className="space-y-4">
              <label className="block text-sm font-bold text-[#1E1B4B]">New password<input required minLength={8} type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" className="mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB]" placeholder="At least 8 characters" /></label>
              <label className="block text-sm font-bold text-[#1E1B4B]">Confirm new password<input required minLength={8} type="password" value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} autoComplete="new-password" className="mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB]" placeholder="Enter the password again" /></label>
              <button disabled={busy} className="ln-primary-action flex w-full items-center justify-center gap-2 px-6 py-4 text-sm font-extrabold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Please wait…' : 'Update password'} <ArrowRight size={18} /></button>
            </form>
          </div>
        </section>
      ) : !session && !showAuth ? (
        <LandingPage onGetStarted={() => openAuth('signup')} onSignIn={() => openAuth('signin')} />
      ) : !session ? (
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-10 md:grid-cols-[1fr_0.9fr] md:pt-16">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 border border-[#1E1B4B] bg-[#F0E100] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]"><Sparkle size={15} weight="fill" /> Your next language starts here</div>
            <h1 className="font-display max-w-2xl text-4xl font-semibold leading-[1.06] text-[#1E1B4B] sm:text-6xl">A new language.<br /><span className="text-[#834DFB]">A wider world.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-[#4C477A] sm:text-lg">Create your learning account, choose a language, and build practical communication skills one lesson at a time.</p>
            <div className="mt-8 flex flex-wrap gap-3 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]"><span className="border border-[#1E1B4B] bg-white px-4 py-2">Guided lessons</span><span className="border border-[#1E1B4B] bg-white px-4 py-2">Useful vocabulary</span><span className="border border-[#1E1B4B] bg-white px-4 py-2">Progress tracking</span></div>
          </div>
          <section className="border-2 border-[#1E1B4B] bg-white p-7 shadow-[8px_8px_0_0_#1E1B4B] sm:p-9">
            <div className="mb-7 flex items-center gap-3 border-b border-[#D4CCF7] pb-5"><span className="grid size-12 place-items-center border-2 border-[#1E1B4B] bg-[#834DFB] text-white"><LockKey size={24} /></span><div><h2 className="font-display text-2xl font-semibold text-[#1E1B4B]">{authAudience === 'admin' ? 'Administrator sign in' : mode === 'signup' ? 'Student registration' : 'Student sign in'}</h2><p className="mt-1 text-sm text-[#4C477A]">{authAudience === 'admin' ? 'Restricted access for the authorized administrator account.' : mode === 'signup' ? 'Create your student learning account.' : 'Sign in to continue learning.'}</p></div></div>
            {forgotPassword ? (
              <form id="auth-form" tabIndex={-1} onSubmit={(event) => void requestPasswordReset(event)} className="space-y-4">
                <label className="block text-sm font-bold text-[#1E1B4B]">Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB]" placeholder="you@example.com" /></label>
                {message && <p role="status" className="border border-[#834DFB] bg-[#EDE9FE] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">{message}</p>}
                <button disabled={busy} className="ln-primary-action flex w-full items-center justify-center gap-2 px-6 py-4 text-sm font-extrabold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Please wait…' : 'Send reset link'} <ArrowRight size={18} /></button>
                <button type="button" className="w-full text-center text-sm font-bold text-[#834DFB] underline-offset-4 hover:underline" onClick={() => { setForgotPassword(false); setMessage('') }}>Back to sign in</button>
              </form>
            ) : (
              <>
                <form id="auth-form" tabIndex={-1} onSubmit={(event) => void handleAuth(event)} className="space-y-4">
                  {mode === 'signup' && <>
                    <label className="block text-sm font-bold text-[#1E1B4B]">Full name<input required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" className="mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB]" placeholder="Your full name" /></label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-bold text-[#1E1B4B]">Age<input required type="number" min={5} max={120} step={1} value={age} onChange={(event) => setAge(event.target.value)} className="mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB]" placeholder="Your age" /></label>
                      <label className="block text-sm font-bold text-[#1E1B4B]">Mobile number<input required type="tel" value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} autoComplete="tel" className="mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB]" placeholder="+919876543210" /></label>
                    </div>
                  </>}
                  <label className="block text-sm font-bold text-[#1E1B4B]">Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB]" placeholder="you@example.com" /></label>
                  <label className="block text-sm font-bold text-[#1E1B4B]">Password<input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className="mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB]" placeholder="At least 8 characters" /></label>
                  {mode === 'signin' && <button type="button" className="text-sm font-bold text-[#834DFB] underline-offset-4 hover:underline" onClick={() => { setForgotPassword(true); setMessage('') }}>Forgot password?</button>}
                  {message && <p role="status" className="border border-[#834DFB] bg-[#EDE9FE] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">{message}</p>}
                  <button disabled={busy} className="ln-primary-action flex w-full items-center justify-center gap-2 px-6 py-4 text-sm font-extrabold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={18} /></button>
                </form>
                {authAudience === 'student' ? <p className="mt-6 text-center text-sm text-[#4C477A]">{mode === 'signup' ? 'Already have a student account?' : 'New to LinguaNest?'} <button className="font-bold text-[#834DFB] underline-offset-4 hover:underline" onClick={() => openAuth(mode === 'signup' ? 'signin' : 'signup', 'student')}>{mode === 'signup' ? 'Student sign in' : 'Create a student account'}</button></p> : <p className="mt-6 text-center text-sm text-[#4C477A]">Administrator access is restricted to the authorized account. <button className="font-bold text-[#834DFB] underline-offset-4 hover:underline" onClick={() => openAuth('signin', 'student')}>Student sign in</button></p>}
              </>
            )}
          </section>
        </section>
      ) : (
        <div className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 lg:py-10">
          <aside className={`ln-learner-sidebar fixed left-4 top-20 z-40 max-h-[calc(100dvh-6rem)] w-[min(19rem,calc(100vw-2rem))] overscroll-contain overflow-y-auto transition-[transform,opacity] duration-200 ease-out lg:top-[88px] lg:h-[calc(100dvh-104px)] lg:max-h-none lg:w-[248px] lg:pr-3 ${mobileMenuOpen ? 'block translate-x-0 opacity-100' : 'hidden -translate-x-2 opacity-0 lg:block lg:translate-x-0 lg:opacity-100'}`}>
            <div className="ln-sidebar-panel border-2 border-[#1E1B4B] bg-white p-3">
              <p className="mb-3 px-3 pt-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#4C477A]">Workspace</p>
              <nav aria-label="Workspace navigation" className="ln-sidebar-nav grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
                {isAdmin && <p className="border border-[#834DFB] bg-[#F5F3FF] px-3 py-2.5 text-sm font-extrabold text-[#1E1B4B]">Administrator workspace</p>}
                {!isAdmin && activePage === 'learning' && workspace === 'learner' ? [['Overview', '#overview'], ['Progress analytics', '#progress-analytics'], ['Learning insights', '#learning-insights'], ['Learning rewards', '#gamification-hub'], ['Review center', '#review-center'], ['Curriculum map', '#curriculum-map'], ['Learning paths', '#learning-paths'], ['Vocabulary', '#vocabulary-area'], ['My languages', '#my-languages'], ['My reports', '#my-issue-reports']].map(([label, href]) => { const sectionId = href.slice(1); const isActive = activeSection === sectionId; return <a key={href} href={href} aria-current={isActive ? 'location' : undefined} onClick={() => { setActiveSection(sectionId); setMobileMenuOpen(false) }} className={`ln-sidebar-link ${isActive ? 'is-active' : ''}`}><span className="ln-sidebar-link-indicator" aria-hidden="true" />{label}</a> }) : null}
                <button onClick={() => { setActivePage('account'); setMobileMenuOpen(false) }} aria-current={activePage === 'account' ? 'page' : undefined} className={`flex items-center gap-2 border px-3 py-2.5 text-left text-sm transition ${activePage === 'account' ? 'border-[#1E1B4B] bg-[#834DFB] font-bold text-white' : 'border-transparent font-semibold text-[#1E1B4B] hover:border-[#D4CCF7] hover:bg-[#F5F3FF]'}`}><UserCircle size={18} /> Account settings</button>
                {activePage === 'account' && <button onClick={() => { setActivePage('learning'); setMobileMenuOpen(false) }} className="border border-transparent px-3 py-2.5 text-left text-sm font-semibold text-[#4C477A] hover:bg-[#F5F3FF]">Back to learning</button>}
              </nav>
              {activePage === 'learning' && workspace === 'learner' && <div className="mt-4 hidden border-t-2 border-[#1E1B4B] pt-4 lg:block"><p className="px-1 text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Your courses</p><button onClick={() => setSelectedCourseCode('en')} className={`mt-2 flex w-full items-center gap-2 border px-3 py-2 text-left text-sm font-bold ${currentCourseCode === 'en' ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-transparent text-[#4C477A] hover:bg-[#F5F3FF]'}`}><span>🇬🇧</span> English <span className="ml-auto text-[11px]">Default</span></button>{activeLanguage && <button onClick={() => setSelectedCourseCode(activeLanguage.code)} className={`mt-1.5 flex w-full items-center gap-2 border px-3 py-2 text-left text-sm font-bold ${currentCourseCode === activeLanguage.code ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-transparent text-[#4C477A] hover:bg-[#F5F3FF]'}`}><span>{languageFlags[activeLanguage.code] ?? '🌐'}</span>{activeLanguage.name}<span className="ml-auto text-[11px]">Active</span></button>}</div>}
            </div>
            {session && <div className="mt-4 border-2 border-[#1E1B4B] bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Current session</p><span className="size-2.5 bg-[#834DFB]" /></div><p className="mt-2 text-sm font-bold text-[#1E1B4B]">Authenticated</p><p className="mt-1 text-xs text-[#4C477A]">Access token expires in</p><p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#834DFB]">{expiryLabel}</p></div>}
          </aside>

          <section className="min-w-0 lg:ml-[260px]">
            {activePage === 'account' ? <ProfileSettings session={session} displayName={profileName} age={profileAge} mobileNumber={profileMobile} preferences={preferences} onProfileUpdated={setProfileName} onPersonalDetailsUpdated={(nextAge, nextMobile) => { setProfileAge(nextAge); setProfileMobile(nextMobile) }} onPreferencesUpdated={setPreferences} /> : isAdmin ? <AdminDashboard /> : <>
            <section id="overview" className="border-2 border-[#1E1B4B] bg-[#1E1B4B] p-7 text-white shadow-[8px_8px_0_0_#834DFB] sm:p-10">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F0E100]">Your learning space</p>
                  <h1 className="font-display mt-3 text-3xl font-semibold text-white sm:text-4xl">Welcome back{profileName ? `, ${profileName}` : ''}.</h1>
                  <p className="mt-3 max-w-2xl leading-7 text-[#D4CCF7]">Small, consistent practice builds lasting language skills. Pick up where your learning journey left off.</p>
                </div>
                <div className="grid size-14 place-items-center border-2 border-[#F0E100] bg-[#834DFB] text-white"><GraduationCap size={30} /></div>
              </div>
              <div id="language-picker" tabIndex={-1} className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#learning-paths" className="ln-primary-action inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold uppercase tracking-wider">Continue learning <ArrowRight size={16} weight="bold" /></a>
                <span className="border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white"><span className="mr-2">🇬🇧</span>English · Default</span>
                {activeLanguage ? <span className="border border-[#1E1B4B] bg-[#F0E100] px-4 py-2 text-sm font-extrabold text-[#1E1B4B]"><span className="mr-2">{languageFlags[activeLanguage.code] ?? '🌐'}</span>{activeLanguage.name} · Active</span> : <span className="border border-white/25 bg-white/10 px-4 py-2 text-sm text-[#D4CCF7]">Choose one additional language</span>}
                <button onClick={() => setShowLanguagePicker((value) => !value)} className="border-2 border-white/40 px-4 py-2 text-sm font-bold text-white transition hover:border-[#F0E100] hover:text-[#F0E100]">{activeLanguage ? 'Change language' : 'Choose language'}</button>
              </div>
            </section>

            {message && <p role="status" className="mt-5 border-2 border-[#834DFB] bg-[#EDE9FE] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">{message}</p>}

            {showLanguagePicker && <section className="mt-6 border-2 border-[#1E1B4B] bg-white p-6"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Language selection</p><h2 className="font-display mt-1 text-xl font-semibold text-[#1E1B4B]">Choose one additional language</h2></div><button onClick={() => setShowLanguagePicker(false)} className="border border-[#1E1B4B] px-3 py-1.5 text-sm font-bold text-[#1E1B4B] hover:bg-[#F5F3FF]">Close</button></div>{loadingLearning ? <p className="mt-5 text-sm text-[#4C477A]">Loading languages…</p> : <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{languages.map((language) => { const selected = active?.language_code === language.code; return <button key={language.code} onClick={() => void chooseLanguage(language.code)} disabled={busy || selected} aria-pressed={selected} className={`border-2 p-4 text-left transition disabled:opacity-60 ${selected ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-[#D4CCF7] bg-[#F9F8FF] text-[#1E1B4B] hover:border-[#834DFB]'}`}><div className="flex items-center justify-between"><span className="text-xl">{languageFlags[language.code] ?? '🌐'}</span>{selected && <CheckCircle size={20} weight="fill" className="text-[#1E1B4B]" />}</div><p className="mt-3 font-extrabold">{language.name}</p><p className="text-sm text-[#4C477A]">{language.native_name}</p><p className="mt-3 text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">{selected ? 'Currently learning' : 'Switch language'} →</p></button>})}</div>}</section>}

            <section className="mt-8 border-2 border-[#1E1B4B] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Selected learning course</p><h2 className="font-display mt-1 text-xl font-semibold text-[#1E1B4B]">{currentCourseName}</h2><p className="mt-1 text-sm text-[#4C477A]">Progress, vocabulary and rewards are stored separately for each course.</p></div><div className="flex flex-wrap gap-2"><button onClick={() => setSelectedCourseCode('en')} aria-pressed={currentCourseCode === 'en'} className={`border-2 px-4 py-2 text-sm font-bold ${currentCourseCode === 'en' ? 'border-[#1E1B4B] bg-[#834DFB] text-white' : 'border-[#1E1B4B] bg-white text-[#1E1B4B] hover:bg-[#F5F3FF]'}`}>🇬🇧 English</button>{activeLanguage && <button onClick={() => setSelectedCourseCode(activeLanguage.code)} aria-pressed={currentCourseCode === activeLanguage.code} className={`border-2 px-4 py-2 text-sm font-bold ${currentCourseCode === activeLanguage.code ? 'border-[#1E1B4B] bg-[#834DFB] text-white' : 'border-[#1E1B4B] bg-white text-[#1E1B4B] hover:bg-[#F5F3FF]'}`}>{languageFlags[activeLanguage.code] ?? '🌐'} {activeLanguage.name}</button>}</div></div></section>

            <div className="mt-8 border-t-2 border-[#D4CCF7] pt-8"><ProgressAnalytics languageCode={currentCourseCode} /></div>

            <div className="mt-8 border-t-2 border-[#D4CCF7] pt-8"><LearningInsights languageCode={currentCourseCode} enrolledLanguages={activeLanguage ? [{ code: 'en', name: 'English' }, { code: activeLanguage.code, name: activeLanguage.name }] : [{ code: 'en', name: 'English' }]} /></div>

            <div className="mt-8 border-t-2 border-[#D4CCF7] pt-8"><GamificationHub languageCode={currentCourseCode} /></div>

            <div className="mt-8 border-t-2 border-[#D4CCF7] pt-8"><ReviewCenter languageCode={currentCourseCode} autoplayPronunciation={preferences.autoplay_pronunciation} /></div>

            <div className="mt-8 border-t-2 border-[#D4CCF7] pt-8"><LearnerFeedbackCenter /></div>

            <div className="mt-8 border-t-2 border-[#D4CCF7] pt-8">
              <CurriculumHub languageCode={currentCourseCode} autoplayPronunciation={preferences.autoplay_pronunciation} />
              <LearningHub languageCode={currentCourseCode} preferredLevel={preferences.preferred_level} autoplayPronunciation={preferences.autoplay_pronunciation} />
              <VocabularyHub languageCode={currentCourseCode} preferredLevel={preferences.preferred_level} autoplayPronunciation={preferences.autoplay_pronunciation} />
            </div>

            <section id="my-languages" className="mt-10 border-2 border-[#1E1B4B] bg-white p-6 sm:p-7">
              <div className="flex items-center gap-3"><span className="grid size-11 place-items-center border-2 border-[#1E1B4B] bg-[#834DFB] text-white"><GlobeHemisphereWest size={23} /></span><div><h2 className="font-display text-xl font-semibold text-[#1E1B4B]">My languages</h2><p className="text-sm text-[#4C477A]">English is available by default, alongside your selected language.</p></div></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="flex items-center gap-3 border border-[#D4CCF7] bg-[#F5F3FF] p-4"><span className="text-2xl">🇬🇧</span><div><p className="font-bold text-[#1E1B4B]">English</p><p className="text-xs text-[#4C477A]">Default language</p></div><span className="ml-auto border border-[#1E1B4B] bg-white px-3 py-1 text-xs font-bold text-[#1E1B4B]">Available</span></div>{activeLanguage ? <div className="flex items-center gap-3 border border-[#1E1B4B] bg-[#F5F3FF] p-4"><span className="text-2xl">{languageFlags[activeLanguage.code] ?? '🌐'}</span><div><p className="font-bold text-[#1E1B4B]">{activeLanguage.name}</p><p className="text-xs text-[#4C477A]">{activeLanguage.native_name}</p></div><span className="ml-auto border border-[#1E1B4B] bg-[#F0E100] px-3 py-1 text-xs font-extrabold text-[#1E1B4B]">Selected</span></div> : <div className="flex items-center justify-between border border-[#D4CCF7] bg-[#F5F3FF] p-4"><p className="text-sm text-[#4C477A]">No additional language selected.</p><button onClick={() => setShowLanguagePicker(true)} className="text-sm font-extrabold text-[#834DFB] underline underline-offset-4">Choose one</button></div>}</div>
            </section>
            </>}
          </section>
        </div>
      )}
      {(session || showAuth || passwordRecovery) && (
        <footer className="border-t-2 border-[#1E1B4B] bg-white px-6 py-8 text-center text-sm font-medium text-[#4C477A]">© {new Date().getFullYear()} LinguaNest · Learn. Practice. Communicate.</footer>
      )}
      {(languageTransition === 'short' || (authReady && !session && !introFinished)) && (
        <LanguageTransition
          key={languageTransition ?? 'intro'}
          variant={languageTransition ?? 'intro'}
          onComplete={() => {
            if (languageTransition === 'short') setLanguageTransition(null)
            else setIntroFinished(true)
          }}
        />
      )}
    </main>
  )
}
