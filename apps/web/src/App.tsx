import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowRightIcon as ArrowRight, BookOpenTextIcon as BookOpenText, LockKeyIcon as LockKey,
  SignOutIcon as SignOut, SparkleIcon as Sparkle, ListIcon as List, XIcon as X,
} from '@phosphor-icons/react'
import { supabase } from './lib/supabase'
import { LandingPage } from './components/LandingPage'
import { LanguageTransition } from './components/LanguageTransition'
import { AdminDashboard } from './components/AdminDashboard'
import { LearnerWorkspace } from './components/LearnerWorkspace'
import type { LearnerPreferences } from './components/ProfileSettings'
import { useToast } from './components/ToastProvider'

type Language = { code: string; name: string; native_name: string }
type Enrolment = { id: string; language_code: string; is_active: boolean }

function normalizeIndianMobileNumber(value: string): string | null {
  const compact = value.trim().replace(/[\s()-]/g, '')
  if (/^[6-9]\d{9}$/.test(compact)) return '+91' + compact
  if (/^91[6-9]\d{9}$/.test(compact)) return '+' + compact
  if (/^0[6-9]\d{9}$/.test(compact)) return '+91' + compact.slice(1)
  if (/^\+[1-9]\d{7,14}$/.test(compact)) return compact
  return null
}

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
  if (/already registered|user already registered|email_exists/.test(lower) || code === 'user_already_exists') {
    return "An account with this email address already exists. Sign in instead."
  }
  if (/password should be at least|password is too short|weak_password/.test(lower) || code === 'weak_password') {
    return "Choose a stronger password with at least 8 characters."
  }
  if (code === '42501') {
    return "Your session may have expired or you don’t have permission to do that. Sign in again and retry."
  }
  if (/invalid email/.test(lower) || code === 'invalid_email') return 'Enter a valid email address and try again.'
  if (/phone.*invalid|invalid.*phone/.test(lower) || code === 'phone_number_invalid') return 'Enter a valid mobile number. For an Indian number, use 10 digits starting with 6–9; the +91 country code is added automatically.'
  if (/too many requests|rate limit/.test(lower)) return 'Too many attempts were made. Wait a few minutes before trying again.'
  if (/signup.*disabled|signups not allowed/.test(lower)) return 'New registrations are temporarily disabled. Please contact the LinguaNest administrator.'
  if (/database error saving new user/.test(lower)) return 'Your account could not be saved because the registration profile could not be created. Please try again; if it continues, contact the administrator.'
  if (code.startsWith('PGRST')) return 'The server could not complete this request. Refresh the page and try again. Error code: ' + code + '.'
  const safeDetail = message && message.length <= 180 && !/\b(sql|postgres|constraint|schema|stack trace|internal server)\b/i.test(message) ? message : ''
  return safeDetail ? fallback + ' Details: ' + safeDetail + (code ? ' (code: ' + code + ')' : '') : fallback
}



export default function App() {
  const { showError, showSuccess } = useToast()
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
  const [authFormError, setAuthFormError] = useState('')
  const [authFieldErrors, setAuthFieldErrors] = useState<Record<string, string>>({})
  const [shakingAuthField, setShakingAuthField] = useState('')
  function validateAuthField(field: string, value: string): string {
    if (field === 'displayName') return value.trim().length >= 2 ? '' : 'Enter your full name (at least 2 characters).'
    if (field === 'age') return Number.isInteger(Number(value)) && Number(value) >= 5 && Number(value) <= 120 ? '' : 'Enter a whole-number age between 5 and 120.'
    if (field === 'mobileNumber') return normalizeIndianMobileNumber(value) ? '' : 'Enter a valid 10-digit Indian mobile number starting with 6–9. The +91 code is added automatically.'
    if (field === 'email') return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value.trim()) ? '' : 'Enter a valid email address, for example name@example.com.'
    if (field === 'password') return value.length >= 8 ? '' : 'Use a password with at least 8 characters.'
    return ''
  }
  function handleAuthFieldBlur(field: string, value: string) {
    if (mode === 'signup' || field === 'email' || field === 'password') {
      const error = validateAuthField(field, value)
      setAuthFieldErrors((current) => ({ ...current, [field]: error }))
      if (error) {
        setShakingAuthField(field)
        window.setTimeout(() => setShakingAuthField((current) => current === field ? '' : current), 550)
      }
    }
  }
  function handleAuthFieldChange(field: string, value: string, setter: (value: string) => void) {
    setter(value)
    setAuthFieldErrors((current) => ({ ...current, [field]: '' }))
  }
  const [languages, setLanguages] = useState<Language[]>([])
  const [active, setActive] = useState<Enrolment | null>(null)
  const [selectedCourseCode, setSelectedCourseCode] = useState('en')
  const [loadingLearning, setLoadingLearning] = useState(false)
  const [roleVerifiedUserId, setRoleVerifiedUserId] = useState<string | null>(null)
  const [showLanguagePicker, setShowLanguagePicker] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [learnerNavVisible, setLearnerNavVisible] = useState(false)
  const [landingMenuOpen, setLandingMenuOpen] = useState(false)
  const [languageTransition, setLanguageTransition] = useState<'short' | null>(null)
  const [introFinished, setIntroFinished] = useState(false)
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
    setAuthFormError('')
    setAuthFieldErrors({})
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
    setAuthFormError('')
    setAuthFieldErrors({})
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
    setMessage('')
    setAuthFormError('')
    setAuthFieldErrors({})
    if (mode === 'signup') {
      if (authAudience !== 'student') {
        setAuthFormError('Administrator accounts are provisioned privately. Public administrator registration is disabled.')
        return
      }
      if (!normalizeIndianMobileNumber(mobileNumber)) {
        setAuthFieldErrors({ mobileNumber: 'Enter a valid 10-digit Indian mobile number starting with 6–9. The +91 country code will be added automatically.' })
        document.getElementById('mobile-number')?.focus()
        document.getElementById('mobile-number')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
      const parsedAge = Number(age)
      if (!Number.isInteger(parsedAge) || parsedAge < 5 || parsedAge > 120) {
        setAuthFieldErrors({ age: 'Enter a whole-number age between 5 and 120.' })
        document.getElementById('signup-age')?.focus()
        document.getElementById('signup-age')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        const normalizedMobile = normalizeIndianMobileNumber(mobileNumber)!
        const parsedAge = Number(age)
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { display_name: displayName.trim(), age: parsedAge, mobile_number: normalizedMobile } },
        })
        if (authError) throw authError
        if (!data.session) {
          setMessage('Student account created. Check your email for the confirmation link, then sign in.')
          showSuccess('Check your inbox to confirm your email address.', 'Account created')
        } else {
          setMessage('Your student account is ready. Choose your additional language to continue.')
          showSuccess('Your account is ready. Choose your additional language to continue.', 'Account created')
        }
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
        showSuccess('You are now signed in to your learning space.', 'Welcome back')
      }
    } catch (cause) {
      const detail = friendlyAppError(cause, mode === 'signup' ? 'We couldn’t create your account. Check the highlighted fields and try again.' : 'We couldn’t sign you in. Check your email address and password, then try again.')
      setAuthFormError(detail)
      showError(detail, 'auth-form', mode === 'signup' ? 'Registration form' : 'Sign-in form')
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
      showSuccess('If an account exists for this email, a reset link has been sent.', 'Check your email')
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
      showSuccess('Your password has been updated. Sign in with your new password.', 'Password updated')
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
      showSuccess('Your additional learning language has been changed. Your previous progress is retained.', 'Language changed')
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

  if (!authReady && session) return <main className="grid min-h-screen place-items-center bg-[#F5F3FF] font-semibold text-[#4C477A]">Loading your learning space…</main>
  if (session && roleVerifiedUserId !== session.user.id) return <main className="grid min-h-screen place-items-center bg-[#F5F3FF] font-semibold text-[#4C477A]">Verifying account permissions…</main>

  return (
    <main className="min-h-screen bg-[#F5F3FF] text-[#1E1B4B]">
      <header className={`sticky top-0 z-30 border-b-2 border-[#1E1B4B] bg-white transition-transform duration-300 ease-out ${headerVisible || mobileMenuOpen || landingMenuOpen ? 'translate-y-0' : '-translate-y-full'}`}>
        <div className="mx-auto flex min-w-0 max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <a href="/" className="flex min-w-0 shrink items-center gap-2 font-extrabold tracking-tight text-[#1E1B4B] sm:gap-3">
            <span className="grid size-9 shrink-0 place-items-center border-2 border-[#1E1B4B] bg-[#834DFB] text-white sm:size-10"><BookOpenText size={20} weight="bold" /></span>
            <span className="font-display truncate text-lg font-semibold sm:text-xl">LinguaNest</span>
          </a>
          {session && <div id="account-actions" tabIndex={-1} className="flex items-center gap-2 sm:gap-3"><div className="hidden border border-[#D4CCF7] bg-[#F5F3FF] px-3 py-1.5 text-right sm:block"><p className="text-[10px] font-extrabold uppercase tracking-wider text-[#834DFB]">Session active</p><p className="font-mono text-xs font-bold tabular-nums text-[#1E1B4B]">{expiryLabel}</p></div><span className="hidden max-w-36 truncate text-sm font-semibold text-[#4C477A] md:inline">{profileName || session.user.email}</span>{!isAdmin && learnerNavVisible && <button onClick={() => setMobileMenuOpen(value => !value)} aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} className="grid size-10 place-items-center border-2 border-[#1E1B4B] bg-white text-[#1E1B4B]">{mobileMenuOpen ? <X size={20} /> : <List size={20} />}</button>}<button onClick={() => void signOut()} disabled={busy} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-3 py-2 text-sm font-bold text-[#1E1B4B] hover:bg-[#ECE8FF] disabled:opacity-50 sm:px-4"><SignOut size={17} /> <span className="hidden sm:inline">Sign out</span></button></div>}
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
              <button type="button" onClick={() => openAuth('signin', 'student')} className="px-3 py-2 text-sm font-bold text-[#1E1B4B] hover:text-[#834DFB] sm:px-4">Student sign in</button>
              <button type="button" onClick={() => openAuth('signin', 'admin')} className="px-3 py-2 text-sm font-bold text-[#4C477A] hover:text-[#834DFB]">Admin</button>
              <button type="button" onClick={() => setLandingMenuOpen(value => !value)} aria-label={landingMenuOpen ? 'Close site navigation' : 'Open site navigation'} aria-expanded={landingMenuOpen} aria-controls="landing-mobile-navigation" className="grid size-10 place-items-center border-2 border-[#1E1B4B] bg-white text-[#1E1B4B] lg:hidden">{landingMenuOpen ? <X size={20} /> : <List size={20} />}</button>
              <button type="button" onClick={() => openAuth('signup', 'student')} className="ln-primary-action shrink-0 px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider sm:px-5 sm:text-sm"><span className="sm:hidden">Register</span><span className="hidden sm:inline">Student registration</span></button>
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
                <label className="block text-sm font-bold text-[#1E1B4B]">Email address<input required type="email" value={email} onChange={(event) => handleAuthFieldChange("email", event.target.value, setEmail)} onBlur={(event) => handleAuthFieldBlur("email", event.target.value)} aria-invalid={Boolean(authFieldErrors.email)} autoComplete="email" className={`mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB] ${shakingAuthField === "email" ? "ln-auth-field-shake" : ""}`} placeholder="you@example.com" />{authFieldErrors.email && <span className="mt-1 block text-xs font-semibold text-red-700">{authFieldErrors.email}</span>}</label>
                {message && <p role="status" className="border border-[#834DFB] bg-[#EDE9FE] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">{message}</p>}
                <button disabled={busy || !supabase} className="ln-primary-action flex w-full items-center justify-center gap-2 px-6 py-4 text-sm font-extrabold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Please wait…' : 'Send reset link'} <ArrowRight size={18} /></button>
                <button type="button" className="w-full text-center text-sm font-bold text-[#834DFB] underline-offset-4 hover:underline" onClick={() => { setForgotPassword(false); setMessage('') }}>Back to sign in</button>
              </form>
            ) : (
              <>
                <style>{`@keyframes ln-auth-earthquake{0%,100%{transform:translateX(0)}10%,30%,50%,70%,90%{transform:translateX(-5px) rotate(-0.6deg)}20%,40%,60%,80%{transform:translateX(5px) rotate(0.6deg)}}.ln-auth-field-shake{animation:ln-auth-earthquake .48s ease-in-out;border-color:#b91c1c!important;outline:2px solid #fecaca;outline-offset:2px}@media(prefers-reduced-motion:reduce){.ln-auth-field-shake{animation:none;outline:3px solid #b91c1c}}`}</style>
                <form id="auth-form" tabIndex={-1} onSubmit={(event) => void handleAuth(event)} className="space-y-4">
                  {mode === 'signup' && <>
                    <label className="block text-sm font-bold text-[#1E1B4B]">Full name<input required maxLength={80} value={displayName} onChange={(event) => handleAuthFieldChange("displayName", event.target.value, setDisplayName)} onBlur={(event) => handleAuthFieldBlur("displayName", event.target.value)} aria-invalid={Boolean(authFieldErrors.displayName)} autoComplete="name" className={`mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB] ${shakingAuthField === "displayName" ? "ln-auth-field-shake" : ""}`} placeholder="Your full name" />{authFieldErrors.displayName && <span className="mt-1 block text-xs font-semibold text-red-700">{authFieldErrors.displayName}</span>}</label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-bold text-[#1E1B4B]">Age<input id="signup-age" required type="number" min={5} max={120} step={1} value={age} aria-invalid={Boolean(authFieldErrors.age)} onChange={(event) => handleAuthFieldChange("age", event.target.value, setAge)} onBlur={(event) => handleAuthFieldBlur("age", event.target.value)} className={`mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB] ${shakingAuthField === "age" ? "ln-auth-field-shake" : ""}`} placeholder="Your age" />{authFieldErrors.age && <span className="mt-1 block text-xs font-semibold text-red-700">{authFieldErrors.age}</span>}</label>
                      <label className="block text-sm font-bold text-[#1E1B4B]">Mobile number<input id="mobile-number" required type="tel" inputMode="tel" value={mobileNumber} aria-invalid={Boolean(authFieldErrors.mobileNumber)} onChange={(event) => handleAuthFieldChange("mobileNumber", event.target.value, setMobileNumber)} onBlur={(event) => handleAuthFieldBlur("mobileNumber", event.target.value)} autoComplete="tel" className={`mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB] ${shakingAuthField === "mobileNumber" ? "ln-auth-field-shake" : ""}`} placeholder="9876543210" />{authFieldErrors.mobileNumber ? <span className="mt-1 block text-xs font-semibold text-red-700">{authFieldErrors.mobileNumber}</span> : <span className="mt-1 block text-xs font-medium text-[#4C477A]">Enter 10 digits. India’s +91 code is added automatically; international numbers may include +country code.</span>}</label>
                    </div>
                  </>}
                  <label className="block text-sm font-bold text-[#1E1B4B]">Email address<input required type="email" value={email} onChange={(event) => handleAuthFieldChange("email", event.target.value, setEmail)} onBlur={(event) => handleAuthFieldBlur("email", event.target.value)} aria-invalid={Boolean(authFieldErrors.email)} autoComplete="email" className={`mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB] ${shakingAuthField === "email" ? "ln-auth-field-shake" : ""}`} placeholder="you@example.com" />{authFieldErrors.email && <span className="mt-1 block text-xs font-semibold text-red-700">{authFieldErrors.email}</span>}</label>
                  <label className="block text-sm font-bold text-[#1E1B4B]">Password<input required minLength={8} type="password" value={password} onChange={(event) => handleAuthFieldChange("password", event.target.value, setPassword)} onBlur={(event) => handleAuthFieldBlur("password", event.target.value)} aria-invalid={Boolean(authFieldErrors.password)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className={`mt-2 w-full border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 font-normal outline-none focus:border-[#834DFB] ${shakingAuthField === "password" ? "ln-auth-field-shake" : ""}`} placeholder="At least 8 characters" />{authFieldErrors.password && <span className="mt-1 block text-xs font-semibold text-red-700">{authFieldErrors.password}</span>}</label>
                  {mode === 'signin' && <button type="button" className="text-sm font-bold text-[#834DFB] underline-offset-4 hover:underline" onClick={() => { setForgotPassword(true); setMessage('') }}>Forgot password?</button>}
                  {authFormError && <div role="alert" aria-live="assertive" className="border-2 border-red-700 bg-red-50 px-4 py-3 text-sm text-red-950"><p className="font-extrabold">{mode === "signup" ? "Registration could not be completed" : "Sign-in could not be completed"}</p><p className="mt-1 leading-6">{authFormError}</p><p className="mt-2 text-xs font-semibold">Check this form for highlighted fields. Your entered details have not been cleared.</p></div>}
                  {message && <p role="status" className="border border-[#834DFB] bg-[#EDE9FE] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">{message}</p>}
                  <button disabled={busy || !supabase} className="ln-primary-action flex w-full items-center justify-center gap-2 px-6 py-4 text-sm font-extrabold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={18} /></button>
                </form>
                {authAudience === 'student' ? <p className="mt-6 text-center text-sm text-[#4C477A]">{mode === 'signup' ? 'Already have a student account?' : 'New to LinguaNest?'} <button className="font-bold text-[#834DFB] underline-offset-4 hover:underline" onClick={() => openAuth(mode === 'signup' ? 'signin' : 'signup', 'student')}>{mode === 'signup' ? 'Student sign in' : 'Create a student account'}</button></p> : <p className="mt-6 text-center text-sm text-[#4C477A]">Administrator access is restricted to the authorized account. <button className="font-bold text-[#834DFB] underline-offset-4 hover:underline" onClick={() => openAuth('signin', 'student')}>Student sign in</button></p>}
              </>
            )}
          </section>
        </section>
      ) : (
        <div className="mx-auto max-w-[1600px] px-5 py-3 sm:px-8">
          {isAdmin ? <AdminDashboard /> : !activeLanguage ? (
            <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-16">
              <div className="border-2 border-[#1E1B4B] bg-white p-6 shadow-[8px_8px_0_0_#834DFB] sm:p-10">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Learner onboarding</p>
                <h1 className="font-display mt-3 text-3xl font-semibold text-[#1E1B4B] sm:text-4xl">Choose your additional language</h1>
                <p className="mt-4 max-w-3xl text-sm leading-7 text-[#4C477A]">English is automatically included as your default learning language. Choose one additional language to complete your setup. You can change it later without losing your learning history.</p>
                <div className="mt-6 flex items-center gap-3 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4">
                  <span className="text-2xl" aria-hidden="true">🇬🇧</span>
                  <div><p className="font-bold text-[#1E1B4B]">English</p><p className="text-xs text-[#4C477A]">Included automatically · Default course</p></div>
                  <span className="ml-auto border border-[#1E1B4B] bg-white px-3 py-1 text-xs font-bold text-[#1E1B4B]">Included</span>
                </div>
                {message && <p role="status" className="mt-5 border-2 border-[#834DFB] bg-[#EDE9FE] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">{message}</p>}
                <h2 className="font-display mt-8 text-xl font-semibold text-[#1E1B4B]">Available additional languages</h2>
                {loadingLearning ? <p className="mt-4 text-sm text-[#4C477A]">Loading available languages…</p> : languages.length ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {languages.map(language => (
                      <button key={language.code} type="button" onClick={() => void chooseLanguage(language.code)} disabled={busy} className="border-2 border-[#1E1B4B] bg-white p-4 text-left transition hover:bg-[#F5F3FF] hover:shadow-[4px_4px_0_0_#834DFB] disabled:cursor-not-allowed disabled:opacity-60">
                        <span className="font-display text-lg font-semibold text-[#1E1B4B]">{language.name}</span>
                        <span className="mt-1 block text-sm text-[#4C477A]">{language.native_name}</span>
                        <span className="mt-4 block text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">{busy ? 'Saving…' : 'Choose language →'}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 border border-[#D4CCF7] bg-[#F5F3FF] p-4">
                    <p className="text-sm text-[#4C477A]">The language list could not be loaded. Check your connection and try again.</p>
                    <button type="button" onClick={() => window.location.reload()} className="mt-3 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F0E100]">Retry</button>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <LearnerWorkspace
              session={session}
              profileName={profileName}
              profileAge={profileAge}
              profileMobile={profileMobile}
              preferences={preferences}
              onProfileUpdated={setProfileName}
              onPersonalDetailsUpdated={(nextAge, nextMobile) => { setProfileAge(nextAge); setProfileMobile(nextMobile) }}
              onPreferencesUpdated={setPreferences}
              languages={languages}
              activeLanguage={activeLanguage}
              currentCourseCode={currentCourseCode}
              currentCourseName={currentCourseName}
              onSelectCourse={setSelectedCourseCode}
              showLanguagePicker={showLanguagePicker}
              onToggleLanguagePicker={() => setShowLanguagePicker(value => !value)}
              loadingLanguages={loadingLearning}
              busy={busy}
              onChooseLanguage={chooseLanguage}
              navOpen={mobileMenuOpen}
              onNavOpenChange={setMobileMenuOpen}
              onNavVisibilityChange={setLearnerNavVisible}
              expiryLabel={expiryLabel}
              message={message}
            />
          )}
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
