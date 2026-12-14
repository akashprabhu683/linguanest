import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowRightIcon as ArrowRight,
  BookOpenTextIcon as BookOpenText,
  ChartLineUpIcon as ChartLineUp,
  CheckCircleIcon as CheckCircle,
  CompassIcon as Compass,
  GlobeHemisphereWestIcon as Globe,
  GraduationCapIcon as GraduationCap,
  SparkleIcon as Sparkle,
  TargetIcon as Target,
  TrophyIcon as Trophy,
  UserCircleIcon as UserCircle,
  SpeakerHighIcon as SpeakerHigh,
  SpeakerSlashIcon as SpeakerSlash,
} from '@phosphor-icons/react'
import { DashboardOverview } from './DashboardOverview'
import { LearningHub } from './LearningHub'
import { LearningInsights } from './LearningInsights'
import { ReviewCenter } from './ReviewCenter'
import { CurriculumHub } from './CurriculumHub'
import { VocabularyHub } from './VocabularyHub'
import { ProgressAnalytics } from './ProgressAnalytics'
import { GamificationHub } from './GamificationHub'
import { LearningRewardNotifier } from './LearningRewardNotifier'
import { ProfileSettings, type LearnerPreferences } from './ProfileSettings'
import { LearnerFeedbackCenter } from './LearnerFeedbackCenter'

type Language = { code: string; name: string; native_name: string }
type PageKey = 'dashboard' | 'learning-paths' | 'curriculum' | 'tests' | 'vocabulary' | 'review' | 'analytics' | 'insights' | 'rewards' | 'reports' | 'languages' | 'account'

type Props = {
  session: Session
  profileName: string
  profileAge: number | null
  profileMobile: string
  preferences: LearnerPreferences
  onProfileUpdated: (name: string) => void
  onPersonalDetailsUpdated: (age: number, mobile: string) => void
  onPreferencesUpdated: (preferences: LearnerPreferences) => void
  languages: Language[]
  activeLanguage: Language | null
  currentCourseCode: string
  currentCourseName: string
  onSelectCourse: (code: string) => void
  showLanguagePicker: boolean
  onToggleLanguagePicker: () => void
  loadingLanguages: boolean
  busy: boolean
  onChooseLanguage: (code: string) => Promise<void>
  navOpen: boolean
  onNavOpenChange: (open: boolean) => void
  onNavVisibilityChange: (visible: boolean) => void
  expiryLabel: string
  message: string
}

const flags: Record<string, string> = {
  en: '🇬🇧', fr: '🇫🇷', de: '🇩🇪', es: '🇪🇸', ja: '🇯🇵',
  ko: '🇰🇷', ta: '🇮🇳', hi: '🇮🇳', zh: '🇨🇳', ar: '🇸🇦',
}

const pages: { id: PageKey; title: string; description: string; group: string }[] = [
  { id: 'learning-paths', title: 'Learning paths', description: 'Choose a learning area and work through lessons in a guided sequence.', group: 'Learn' },
  { id: 'curriculum', title: 'Curriculum', description: 'Explore the complete course structure from foundations to fluency.', group: 'Learn' },
  { id: 'tests', title: 'Tests & quizzes', description: 'Practise what you have learned through lesson exercises and knowledge checks.', group: 'Practise' },
  { id: 'vocabulary', title: 'Vocabulary', description: 'Build useful vocabulary and track the words you know.', group: 'Practise' },
  { id: 'review', title: 'Review centre', description: 'Revisit words and exercises selected from your learning history.', group: 'Practise' },
  { id: 'analytics', title: 'Analytics', description: 'Review completion, accuracy and activity for your selected language.', group: 'Progress' },
  { id: 'insights', title: 'Insights', description: 'Understand learning habits, strengths and suggested next steps.', group: 'Progress' },
  { id: 'rewards', title: 'Rewards', description: 'Track your XP, daily goals, streaks, challenges and achievements.', group: 'Progress' },
  { id: 'reports', title: 'Feedback & reports', description: 'Submit lesson issues and follow their status and team responses.', group: 'Account' },
  { id: 'languages', title: 'My languages', description: 'Manage your active learning language and switch courses.', group: 'Account' },
  { id: 'account', title: 'Account settings', description: 'Update your personal information, preferences and password.', group: 'Account' },
]

const tileIcons: Record<PageKey, typeof BookOpenText> = {
  dashboard: GraduationCap,
  'learning-paths': Compass,
  curriculum: BookOpenText,
  tests: Target,
  vocabulary: BookOpenText,
  review: CheckCircle,
  analytics: ChartLineUp,
  insights: Sparkle,
  rewards: Trophy,
  reports: Target,
  languages: Globe,
  account: UserCircle,
}

export function LearnerWorkspace(props: Props) {
  const validPages = new Set<PageKey>(['dashboard', 'learning-paths', 'curriculum', 'tests', 'vocabulary', 'review', 'analytics', 'insights', 'rewards', 'reports', 'languages', 'account'])
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try { return window.localStorage.getItem('linguanest:sound-effects-v1') !== 'false' } catch { return true }
  })
  const [initialReviewExerciseId, setInitialReviewExerciseId] = useState<string | null>(null)
  const [page, setPage] = useState<PageKey>(() => {
    const requested = new URLSearchParams(window.location.search).get('page') as PageKey | null
    return requested && validPages.has(requested) ? requested : 'dashboard'
  })
  const currentPage = pages.find(item => item.id === page)

  useEffect(() => {
    const visible = page !== 'dashboard'
    props.onNavVisibilityChange(visible)
    if (!visible) props.onNavOpenChange(false)
  }, [page, props.onNavOpenChange, props.onNavVisibilityChange])

  useEffect(() => {
    const syncPageFromHistory = () => {
      const requested = new URLSearchParams(window.location.search).get('page') as PageKey | null
      setPage(requested && validPages.has(requested) ? requested : 'dashboard')
    }
    window.addEventListener('popstate', syncPageFromHistory)
    return () => window.removeEventListener('popstate', syncPageFromHistory)
  }, [])
  const activeCourse = page === 'dashboard' ? 'Your learning space' : currentPage?.title ?? 'Your learning space'

  function navigate(next: PageKey, exerciseId?: string) {
    setInitialReviewExerciseId(next === 'review' ? exerciseId ?? null : null)
    setPage(next)
    const url = new URL(window.location.href)
    if (next === 'dashboard') url.searchParams.delete('page')
    else url.searchParams.set('page', next)
    window.history.pushState({}, '', url)
    props.onNavOpenChange(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    const syncSound = (event: Event) => {
      const custom = event as CustomEvent<boolean>
      if (typeof custom.detail === 'boolean') setSoundEnabled(custom.detail)
      else {
        try { setSoundEnabled(window.localStorage.getItem('linguanest:sound-effects-v1') !== 'false') } catch { setSoundEnabled(true) }
      }
    }
    window.addEventListener('linguanest:sound-setting', syncSound)
    window.addEventListener('storage', syncSound)
    return () => {
      window.removeEventListener('linguanest:sound-setting', syncSound)
      window.removeEventListener('storage', syncSound)
    }
  }, [])

  function toggleSoundEffects() {
    const next = !soundEnabled
    setSoundEnabled(next)
    try { window.localStorage.setItem('linguanest:sound-effects-v1', String(next)) } catch { /* preference remains session-local */ }
    window.dispatchEvent(new CustomEvent('linguanest:sound-setting', { detail: next }))
  }

  function pageButton(item: typeof pages[number], compact = false) {
    const Icon = tileIcons[item.id]
    const selected = page === item.id
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => navigate(item.id)}
        aria-current={selected ? 'page' : undefined}
        className={compact
          ? 'flex min-w-0 items-center gap-2 border-b-2 px-2 py-2.5 text-left text-[11px] font-extrabold transition sm:px-3 sm:py-3 sm:text-xs ' + (selected ? 'border-[#834DFB] bg-[#F5F3FF] text-[#1E1B4B]' : 'border-transparent text-[#4C477A] hover:border-[#D4CCF7] hover:bg-[#F5F3FF]')
          : 'group flex min-h-36 flex-col items-start border-2 border-[#1E1B4B] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:bg-[#F5F3FF] hover:shadow-[5px_5px_0_0_#834DFB]'}
      >
        {compact ? <><Icon className="shrink-0" size={17} /><span className="truncate">{item.title}</span></> : <><span className="grid size-11 place-items-center border-2 border-[#1E1B4B] bg-[#F5F3FF] text-[#834DFB] transition group-hover:bg-[#834DFB] group-hover:text-white"><Icon size={23} /></span><span className="mt-4 font-display text-lg font-semibold text-[#1E1B4B]">{item.title}</span><span className="mt-2 text-sm leading-6 text-[#4C477A]">{item.description}</span><span className="mt-auto inline-flex items-center gap-2 pt-4 text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Open page <ArrowRight size={15} /></span></>}
      </button>
    )
  }

  return (
    <div className="min-w-0">
      <LearningRewardNotifier languageCode={props.currentCourseCode} />
      {props.navOpen && page !== 'dashboard' && (
        <nav aria-label="Learner pages" className="mb-4 border-2 border-[#1E1B4B] bg-white p-2 shadow-[4px_4px_0_0_#834DFB] sm:p-3">
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 sm:grid-cols-3 lg:grid-cols-4">
            <button type="button" onClick={() => navigate('dashboard')} aria-current={page === 'dashboard' ? 'page' : undefined} className={'flex min-w-0 items-center gap-2 border-b-2 px-2 py-2.5 text-left text-[11px] font-extrabold sm:px-3 sm:py-3 sm:text-xs ' + (page === 'dashboard' ? 'border-[#834DFB] bg-[#F5F3FF] text-[#1E1B4B]' : 'border-transparent text-[#4C477A] hover:border-[#D4CCF7] hover:bg-[#F5F3FF]')}><GraduationCap className="shrink-0" size={17} />Dashboard</button>
            {pages.map(item => pageButton(item, true))}
          </div>
        </nav>
      )}

      <div className="mx-auto max-w-7xl py-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">LinguaNest learner workspace</p>
            <h1 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B] sm:text-3xl">{activeCourse}</h1>
            <p className="mt-1 text-sm text-[#4C477A]">{props.currentCourseName} course · Session expires in <span className="font-mono font-bold tabular-nums text-[#1E1B4B]">{props.expiryLabel}</span></p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleSoundEffects} aria-pressed={soundEnabled} aria-label={soundEnabled ? 'Turn sound effects off' : 'Turn sound effects on'} title={soundEnabled ? 'Sound effects on' : 'Sound effects off'} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF]">
              {soundEnabled ? <SpeakerHigh size={17} weight="bold" /> : <SpeakerSlash size={17} weight="bold" />}
              <span>{soundEnabled ? 'Sound on' : 'Sound off'}</span>
            </button>
            {page !== 'dashboard' && <button type="button" onClick={() => navigate('dashboard')} className="border-2 border-[#1E1B4B] bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F0E100]">Back to Dashboard</button>}

          </div>
        </div>

        {page !== 'dashboard' && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs font-bold text-[#6B668D]" aria-label="Breadcrumb">
            <button type="button" onClick={() => navigate('dashboard')} className="text-[#834DFB] underline underline-offset-4">Dashboard</button>
            <span aria-hidden="true">/</span><span className="text-[#1E1B4B]">{currentPage?.title}</span>
          </div>
        )}

        <div className="mb-6 border-2 border-[#1E1B4B] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[10px] font-extrabold uppercase tracking-wider text-[#834DFB]">Selected learning course</p><p className="font-display mt-1 text-lg font-semibold text-[#1E1B4B]">{props.currentCourseName}</p><p className="mt-1 text-xs text-[#4C477A]">Switch between English and your selected additional language, or change that language.</p></div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => navigate('languages')} className="border-2 border-[#1E1B4B] bg-[#F0E100] px-3 py-2 text-xs font-extrabold text-[#1E1B4B] hover:bg-[#E8D900]">Change learning language</button>
              <button type="button" onClick={() => props.onSelectCourse('en')} aria-pressed={props.currentCourseCode === 'en'} className={'border-2 px-3 py-2 text-xs font-bold ' + (props.currentCourseCode === 'en' ? 'border-[#1E1B4B] bg-[#834DFB] text-white' : 'border-[#D4CCF7] bg-white text-[#1E1B4B] hover:bg-[#F5F3FF]')}>🇬🇧 English</button>
              {props.activeLanguage && <button type="button" onClick={() => props.onSelectCourse(props.activeLanguage!.code)} aria-pressed={props.currentCourseCode === props.activeLanguage.code} className={'border-2 px-3 py-2 text-xs font-bold ' + (props.currentCourseCode === props.activeLanguage.code ? 'border-[#1E1B4B] bg-[#834DFB] text-white' : 'border-[#D4CCF7] bg-white text-[#1E1B4B] hover:bg-[#F5F3FF]')}>{flags[props.activeLanguage.code] ?? '🌐'} {props.activeLanguage.name}</button>}
            </div>
          </div>
        </div>

        {props.message && <p role="status" className="mb-6 border-2 border-[#834DFB] bg-[#EDE9FE] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">{props.message}</p>}

        {page === 'dashboard' && (
          <div className="space-y-8">
            <section className="border-2 border-[#1E1B4B] bg-[#1E1B4B] p-7 text-white shadow-[8px_8px_0_0_#834DFB] sm:p-10">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F0E100]">Your learning space</p><h2 className="font-display mt-3 text-3xl font-semibold text-white sm:text-4xl">Welcome back{props.profileName ? ', ' + props.profileName : ''}.</h2><p className="mt-3 max-w-2xl leading-7 text-[#D4CCF7]">Your learning tools now live on dedicated pages. Choose where you want to continue.</p></div>
                <div className="grid size-14 place-items-center border-2 border-[#F0E100] bg-[#834DFB] text-white"><GraduationCap size={30} /></div>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => navigate('learning-paths')} className="inline-flex items-center gap-2 border-2 border-[#F0E100] bg-[#F0E100] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-white">Continue learning <ArrowRight size={16} /></button>
                <span className="border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white">{flags[props.currentCourseCode] ?? '🌐'} {props.currentCourseName}</span>
                <button type="button" onClick={() => navigate('languages')} className="border-2 border-white/40 px-4 py-2.5 text-xs font-bold text-white hover:border-[#F0E100] hover:text-[#F0E100]">Manage languages</button>
              </div>
            </section>
            <DashboardOverview languageCode={props.currentCourseCode} languageName={props.currentCourseName} />
            <section aria-labelledby="dashboard-pages-heading">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Your workspace</p><h2 id="dashboard-pages-heading" className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">Choose a destination</h2></div><p className="text-xs font-semibold text-[#6B668D]">12 dedicated pages</p></div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{pages.map(item => pageButton(item))}</div>
            </section>
            <section className="grid gap-4 md:grid-cols-2">
              <button type="button" onClick={() => navigate('analytics')} className="border-2 border-[#1E1B4B] bg-[#F0E100] p-5 text-left hover:bg-white"><p className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Progress snapshot</p><p className="font-display mt-2 text-xl font-semibold text-[#1E1B4B]">View your learning analytics</p><span className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Open analytics <ArrowRight size={15} /></span></button>
              <button type="button" onClick={() => navigate('account')} className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-5 text-left hover:bg-white"><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Account</p><p className="font-display mt-2 text-xl font-semibold text-[#1E1B4B]">Update your details and password</p><span className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Account settings <ArrowRight size={15} /></span></button>
            </section>
          </div>
        )}

        {page === 'learning-paths' && <LearningHub languageCode={props.currentCourseCode} preferredLevel={props.preferences.preferred_level} autoplayPronunciation={props.preferences.autoplay_pronunciation} />}
        {page === 'curriculum' && <CurriculumHub languageCode={props.currentCourseCode} autoplayPronunciation={props.preferences.autoplay_pronunciation} />}
        {page === 'tests' && (
          <section className="space-y-6">
            <div className="border-2 border-[#1E1B4B] bg-white p-6 sm:p-8"><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Knowledge checks</p><h2 className="font-display mt-2 text-2xl font-semibold text-[#1E1B4B]">Tests are built into your lessons</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-[#4C477A]">Each lesson includes interactive exercises that check understanding as you learn. You can answer multiple-choice, fill-in-the-blank, listening, matching and sentence-order questions. Your results and explanations are saved to your learning history.</p><div className="mt-5 flex flex-wrap gap-2">{['Multiple choice','Fill in the blank','Listening','Matching','Sentence order'].map(label => <span key={label} className="border border-[#D4CCF7] bg-[#F5F3FF] px-3 py-2 text-xs font-bold text-[#1E1B4B]">{label}</span>)}</div><div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => navigate('learning-paths')} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#834DFB] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#6D28D9]">Choose a lesson <ArrowRight size={16} /></button><button type="button" onClick={() => navigate('curriculum')} className="border-2 border-[#1E1B4B] bg-white px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F0E100]">Browse curriculum</button></div></div>
            <div className="grid gap-4 md:grid-cols-2">{['Learn first, then practise','Immediate answer feedback','Explanations after each answer','Progress saved per language'].map((label,index) => <div key={label} className="border-2 border-[#1E1B4B] bg-white p-5"><p className="font-mono text-xs font-bold text-[#834DFB]">0{index+1}</p><p className="mt-2 font-display text-lg font-semibold text-[#1E1B4B]">{label}</p></div>)}</div>
          </section>
        )}
        {page === 'vocabulary' && <VocabularyHub languageCode={props.currentCourseCode} preferredLevel={props.preferences.preferred_level} autoplayPronunciation={props.preferences.autoplay_pronunciation} />}
        {page === 'review' && <ReviewCenter languageCode={props.currentCourseCode} autoplayPronunciation={props.preferences.autoplay_pronunciation} initialExerciseId={initialReviewExerciseId} />}
        {page === 'analytics' && <ProgressAnalytics languageCode={props.currentCourseCode} />}
        {page === 'insights' && <LearningInsights languageCode={props.currentCourseCode} enrolledLanguages={props.activeLanguage ? [{ code: 'en', name: 'English' }, { code: props.activeLanguage.code, name: props.activeLanguage.name }] : [{ code: 'en', name: 'English' }]} onNavigate={navigate} />}
        {page === 'rewards' && <GamificationHub languageCode={props.currentCourseCode} />}
        {page === 'reports' && <LearnerFeedbackCenter />}

        {page === 'languages' && (
          <section className="space-y-6">
            <div className="border-2 border-[#1E1B4B] bg-white p-6 sm:p-8"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Language management</p><h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">My languages</h2><p className="mt-2 text-sm leading-6 text-[#4C477A]">English is available by default. Choose one additional language to practise.</p></div><button type="button" onClick={props.onToggleLanguagePicker} className="border-2 border-[#1E1B4B] bg-[#F0E100] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">{props.showLanguagePicker ? 'Close language picker' : props.activeLanguage ? 'Change language' : 'Choose language'}</button></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2"><article className="flex items-center gap-3 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4"><span className="text-2xl">🇬🇧</span><div><p className="font-bold text-[#1E1B4B]">English</p><p className="text-xs text-[#4C477A]">Default course</p></div><span className="ml-auto border border-[#1E1B4B] bg-white px-3 py-1 text-xs font-bold text-[#1E1B4B]">Available</span></article>{props.activeLanguage ? <article className="flex items-center gap-3 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4"><span className="text-2xl">{flags[props.activeLanguage.code] ?? '🌐'}</span><div><p className="font-bold text-[#1E1B4B]">{props.activeLanguage.name}</p><p className="text-xs text-[#4C477A]">{props.activeLanguage.native_name}</p></div><span className="ml-auto border border-[#1E1B4B] bg-[#F0E100] px-3 py-1 text-xs font-extrabold text-[#1E1B4B]">Selected</span></article> : <p className="border border-dashed border-[#D4CCF7] bg-[#F5F3FF] p-4 text-sm text-[#4C477A]">No additional language selected yet.</p>}</div>
              {props.showLanguagePicker && <div className="mt-5 border-t-2 border-[#D4CCF7] pt-5"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Available languages</h3>{props.loadingLanguages ? <p className="mt-3 text-sm text-[#4C477A]">Loading languages…</p> : <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{props.languages.map(language => { const selected = props.activeLanguage?.code === language.code; return <button key={language.code} type="button" onClick={() => void props.onChooseLanguage(language.code)} disabled={props.busy || selected} aria-pressed={selected} className={'border-2 p-4 text-left transition disabled:opacity-60 ' + (selected ? 'border-[#1E1B4B] bg-[#F0E100]' : 'border-[#D4CCF7] bg-white hover:border-[#834DFB] hover:bg-[#F5F3FF]')}><span className="text-2xl">{flags[language.code] ?? '🌐'}</span><p className="mt-2 font-extrabold text-[#1E1B4B]">{language.name}</p><p className="text-sm text-[#4C477A]">{language.native_name}</p><p className="mt-3 text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">{selected ? 'Currently learning' : 'Switch language'} →</p></button>})}</div>}</div>}
            </div>
          </section>
        )}

        {page === 'account' && <ProfileSettings session={props.session} displayName={props.profileName} age={props.profileAge} mobileNumber={props.profileMobile} preferences={props.preferences} onProfileUpdated={props.onProfileUpdated} onPersonalDetailsUpdated={props.onPersonalDetailsUpdated} onPreferencesUpdated={props.onPreferencesUpdated} />}
        <div className="mt-8 flex items-center justify-between gap-3 border-t-2 border-[#D4CCF7] pt-5"><p className="text-xs text-[#6B668D]">LinguaNest · Learn. Practise. Communicate.</p>{page !== 'dashboard' && <button type="button" onClick={() => navigate('dashboard')} className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB] underline underline-offset-4">Back to Dashboard</button>}</div>
      </div>
    </div>
  )
}
