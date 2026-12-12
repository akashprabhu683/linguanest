import { useState } from 'react'
import { CustomSelect } from './CustomSelect'
import {
  ArrowRightIcon as ArrowRight,
  BookOpenTextIcon as BookOpenText,
  BrainIcon as Brain,
  ChartLineUpIcon as ChartLineUp,
  CheckCircleIcon as CheckCircle,
  CompassIcon as Compass,
  FlameIcon as Flame,
  GraduationCapIcon as GraduationCap,
  HeadphonesIcon as Headphones,
  LightningIcon as Lightning,
  ListChecksIcon as ListChecks,
  PlayIcon as Play,
  SpeakerHighIcon as SpeakerHigh,
  TargetIcon as Target,
  TrophyIcon as Trophy,
} from '@phosphor-icons/react'
import { speakText } from '../lib/speech'

type LandingPageProps = {
  onGetStarted: () => void
  onSignIn: () => void
  isAuthenticated?: boolean
  onDashboard?: () => void
}

const languages = [
  { flagCode: 'fr', code: 'fr', name: 'French', native: 'Français' },
  { flagCode: 'de', code: 'de', name: 'German', native: 'Deutsch' },
  { flagCode: 'es', code: 'es', name: 'Spanish', native: 'Español' },
  { flagCode: 'jp', code: 'ja', name: 'Japanese', native: '日本語' },
  { flagCode: 'kr', code: 'ko', name: 'Korean', native: '한국어' },
  { flagCode: 'in', code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { flagCode: 'in', code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { flagCode: 'cn', code: 'zh', name: 'Chinese', native: '中文' },
  { flagCode: 'sa', code: 'ar', name: 'Arabic', native: 'العربية' },
]

const stepperSteps = [
  {
    number: '01',
    title: 'Choose a language',
    detail: 'Start with the language you want to learn and follow a structured route from the foundations onward.',
  },
  {
    number: '02',
    title: 'Learn in small steps',
    detail: 'Work through focused lessons that introduce vocabulary, grammar, reading and communication skills.',
  },
  {
    number: '03',
    title: 'Practise and progress',
    detail: 'Answer interactive exercises, review explanations and keep track of completed learning.',
  },
]

const stages = [
  { number: '01', title: 'Foundations', level: 'Pre-A1', detail: 'Letters, sounds, spelling and your first words.', icon: BookOpenText },
  { number: '02', title: 'Words & vocabulary', level: 'A1', detail: 'Build a useful vocabulary for everyday topics.', icon: Brain },
  { number: '03', title: 'Grammar & sentences', level: 'A1–A2', detail: 'Turn words into clear statements and questions.', icon: ListChecks },
  { number: '04', title: 'Reading & writing', level: 'A2–B1', detail: 'Understand passages and express complete ideas.', icon: BookOpenText },
  { number: '05', title: 'Communication', level: 'B1–B2', detail: 'Practise listening and real-life conversations.', icon: Headphones },
  { number: '06', title: 'Fluency & mastery', level: 'B2–C1+', detail: 'Develop flexible, confident communication.', icon: Trophy },
]

const practiceTabs = [
  { id: 'mc', title: 'Choose with purpose', detail: 'Multiple-choice questions reinforce meaning and usage.', icon: Target },
  { id: 'fib', title: 'Complete the thought', detail: 'Fill-in exercises help you recall words in context.', icon: Brain },
  { id: 'listen', title: 'Train your ear', detail: 'Listening practice connects written words with sound.', icon: Headphones },
  { id: 'match', title: 'Connect the meaning', detail: 'Matching tasks build links between words and definitions.', icon: Compass },
  { id: 'order', title: 'Build the sentence', detail: 'Put words in order and practise natural sentence structure.', icon: ListChecks },
] as const

type PracticeTabId = (typeof practiceTabs)[number]['id']

const approachRows = [
  {
    number: '01',
    title: 'A route, not a random list',
    detail: 'Lessons are organised into stages so foundational knowledge supports the skills that come next.',
  },
  {
    number: '02',
    title: 'Understand, then practise',
    detail: 'Mix learning content with different exercise formats and explanations that make mistakes useful.',
  },
  {
    number: '03',
    title: 'Your learning stays connected',
    detail: 'Your account brings language selection, lesson progress, vocabulary and learning insights into one space.',
  },
]

export function LandingPage({ onGetStarted, onSignIn, isAuthenticated = false, onDashboard }: LandingPageProps) {
  const [activeStep, setActiveStep] = useState(0)
  const [activeTab, setActiveTab] = useState<PracticeTabId>('mc')
  const [showAllLanguages, setShowAllLanguages] = useState(false)

  // Self-contained interactive playground state (never touches DB or learner XP)
  const [demoMcChoice, setDemoMcChoice] = useState<string | null>(null)
  const [demoMcChecked, setDemoMcChecked] = useState(false)

  const [demoFibInput, setDemoFibInput] = useState('')
  const [demoFibChecked, setDemoFibChecked] = useState(false)

  const [demoListenChoice, setDemoListenChoice] = useState<string | null>(null)
  const [demoListenChecked, setDemoListenChecked] = useState(false)
  const [demoListenNote, setDemoListenNote] = useState('')

  const [demoMatches, setDemoMatches] = useState<Record<string, string>>({})
  const [demoMatchChecked, setDemoMatchChecked] = useState(false)

  const [demoOrderTokens, setDemoOrderTokens] = useState<string[]>([])
  const [demoOrderChecked, setDemoOrderChecked] = useState(false)

  const sentenceBank = ['m’appelle', 'Je', 'Lina', '.']

  async function playDemoAudio(phrase: string, lang: string) {
    setDemoListenNote('')
    const res = await speakText(phrase, lang)
    if (!res.ok) setDemoListenNote(res.message)
  }

  return (
    <div className="overflow-x-hidden">
      {/* HERO */}
      <section id="top" className="border-b-2 border-[#1E1B4B] bg-[#F5F3FF]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-20">
          <div className="min-w-0">
            <h1 className="font-display max-w-2xl text-[2.75rem] font-semibold leading-[1.02] text-[#1E1B4B] sm:text-6xl lg:text-[4.5rem]">
              Learn a language.
              <span className="mt-2 block text-[#834DFB]">Open up a world.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-[#4C477A] sm:text-lg">
              Go beyond memorising words. Build real language skills through guided lessons, practical exercises and a learning path that grows with you.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onGetStarted}
                className="ln-primary-action inline-flex items-center gap-3 px-7 py-4 text-sm font-extrabold uppercase tracking-wider"
              >
                Start learning <ArrowRight size={18} weight="bold" />
              </button>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-7 py-4 text-sm font-extrabold uppercase tracking-wider text-[#1E1B4B] transition hover:bg-[#ECE8FF]"
              >
                Explore the experience
              </a>
            </div>
          </div>

          {/* Right column: Student learning a language on a device */}
          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="border-2 border-[#1E1B4B] bg-white p-5 shadow-[8px_8px_0_0_#1E1B4B] sm:p-7">
              <div className="flex items-center justify-between border-b-2 border-[#1E1B4B] pb-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center bg-[#834DFB] text-white">
                    <BookOpenText size={20} weight="bold" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4C477A]">Active Session</p>
                    <p className="text-sm font-extrabold text-[#1E1B4B]">French · Stage 02 (A1)</p>
                  </div>
                </div>
                <span className="ln-yellow-badge inline-flex items-center gap-1.5 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
                  <Lightning size={14} weight="fill" /> +25 XP
                </span>
              </div>

              {/* Editorial Illustration of student learning with a tablet/laptop */}
              <div className="mt-5 grid gap-5 sm:grid-cols-[0.95fr_1.05fr] sm:items-center">
                <div className="border border-[#D4CCF7] bg-[#F5F3FF] p-4">
                  <svg
                    viewBox="0 0 240 210"
                    className="h-auto w-full"
                    role="img"
                    aria-label="Illustration of a student learning a language on a tablet"
                  >
                    {/* Architectural grid backdrop */}
                    <rect x="8" y="8" width="224" height="194" fill="#FFFFFF" stroke="#1E1B4B" strokeWidth="2" />
                    <line x1="8" y1="54" x2="232" y2="54" stroke="#D4CCF7" strokeWidth="1.5" />
                    <rect x="18" y="20" width="68" height="22" fill="#F0E100" stroke="#1E1B4B" strokeWidth="1.5" />
                    <text x="27" y="35" fill="#1E1B4B" fontSize="10" fontWeight="800" fontFamily="sans-serif">BONJOUR</text>
                    <rect x="150" y="20" width="70" height="22" fill="#834DFB" />
                    <text x="160" y="35" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="sans-serif">STAGE 02</text>

                    {/* Student figure */}
                    <circle cx="88" cy="92" r="22" fill="#1E1B4B" />
                    <circle cx="88" cy="95" r="14" fill="#F5F3FF" />
                    <path d="M52 178 C52 140, 124 140, 124 178 Z" fill="#834DFB" stroke="#1E1B4B" strokeWidth="2" />

                    {/* Student's tablet / device */}
                    <polygon points="108,128 206,112 214,174 116,188" fill="#FFFFFF" stroke="#1E1B4B" strokeWidth="2.5" />
                    <polygon points="116,136 198,122 204,166 122,178" fill="#F5F3FF" stroke="#1E1B4B" strokeWidth="1.5" />
                    <line x1="128" y1="146" x2="184" y2="137" stroke="#834DFB" strokeWidth="3" />
                    <line x1="130" y1="158" x2="174" y2="151" stroke="#1E1B4B" strokeWidth="2" />
                    <rect x="166" y="156" width="24" height="10" fill="#F0E100" stroke="#1E1B4B" strokeWidth="1" />
                  </svg>
                </div>

                <div className="space-y-4">
                  <div className="border border-[#D4CCF7] bg-[#F9F8FF] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4C477A]">Current exercise</p>
                    <p className="mt-1.5 text-base font-extrabold text-[#1E1B4B]">Build your first sentence</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {['Je', 'parle', 'français', '.'].map((token) => (
                        <span
                          key={token}
                          className="border border-[#1E1B4B] bg-white px-2.5 py-1 text-xs font-bold text-[#1E1B4B]"
                        >
                          {token}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="border border-[#1E1B4B] bg-[#1E1B4B] p-4 text-white">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#D4CCF7]">Path completion</span>
                      <span className="text-[#F0E100]">4 / 6 stages</span>
                    </div>
                    <div className="mt-2.5 h-2.5 w-full bg-white/15">
                      <div className="h-full w-2/3 bg-[#F0E100]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LANGUAGE DISCOVERY MARQUEE */}
      <section id="languages" className="border-b-2 border-[#1E1B4B] bg-white py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]"><span className="font-mono text-[#1E1B4B]/45">01 /</span>Language discovery</p>
              <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#1E1B4B] sm:text-3xl">
                Nine languages. One structured home.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAllLanguages((open) => !open)}
              aria-expanded={showAllLanguages}
              className="border border-[#1E1B4B] bg-[#F5F3FF] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] transition hover:bg-[#ECE8FF]"
            >
              {showAllLanguages ? 'Hide full directory' : 'View all 9 languages'}
            </button>
          </div>
        </div>

        {/* Continuous Marquee (pauses on hover/focus, respects prefers-reduced-motion) */}
        <div className="ln-marquee-wrapper mt-7 overflow-hidden border-y border-[#D4CCF7] bg-[#F5F3FF] py-4">
          <div className="ln-marquee-track">
            <ul className="flex items-center gap-4 px-2" aria-label="Available target languages">
              {languages.map((language) => (
                <li
                  key={language.code}
                  className="flex shrink-0 items-center gap-3 border border-[#1E1B4B] bg-white px-5 py-3"
                >
                  <img src={`/flags/${language.flagCode}.svg`} alt="" aria-hidden="true" className="h-5 w-7 shrink-0 object-cover" loading="eager" decoding="async" />
                  <div>
                    <p className="text-sm font-extrabold text-[#1E1B4B]">{language.name}</p>
                    <p className="text-xs font-medium text-[#4C477A]">{language.native}</p>
                  </div>
                </li>
              ))}
            </ul>
            {/* Visual duplicate for seamless infinite scroll — hidden from screen readers */}
            <ul className="flex items-center gap-4 px-2 max-motion-reduce:hidden" aria-hidden="true">
              {languages.map((language) => (
                <li
                  key={`dup-${language.code}`}
                  className="flex shrink-0 items-center gap-3 border border-[#1E1B4B] bg-white px-5 py-3"
                >
                  <img src={`/flags/${language.flagCode}.svg`} alt="" className="h-5 w-7 shrink-0 object-cover" loading="eager" decoding="async" />
                  <div>
                    <p className="text-sm font-extrabold text-[#1E1B4B]">{language.name}</p>
                    <p className="text-xs font-medium text-[#4C477A]">{language.native}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Accessible, mobile-friendly full list toggle */}
        {showAllLanguages && (
          <div className="mx-auto mt-6 max-w-7xl px-5 sm:px-8">
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-9">
              {languages.map((language) => (
                <div
                  key={`grid-${language.code}`}
                  className="border border-[#1E1B4B] bg-[#F5F3FF] px-3 py-3 text-center"
                >
                  <span className="text-2xl" aria-hidden="true">{language.flag}</span>
                  <p className="mt-1.5 text-xs font-extrabold text-[#1E1B4B]">{language.name}</p>
                  <p className="text-[11px] text-[#4C477A]">{language.native}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* HOW LINGUANEST WORKS — INTERACTIVE SPLIT STEPPER */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]"><span className="font-mono text-[#1E1B4B]/45">02 /</span>How LinguaNest works</p>
          <h2 className="font-display mt-3 text-3xl font-semibold text-[#1E1B4B] sm:text-4xl">
            A learning routine that makes sense.
          </h2>
          <p className="mt-4 text-base leading-7 text-[#4C477A]">
            Know what to learn, practise what you understand, and see how far you have come.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
          {/* Left column: 3 vertically stacked interactive steps */}
          <div className="flex flex-col divide-y-2 divide-[#1E1B4B] border-2 border-[#1E1B4B] bg-white" role="tablist" aria-label="How LinguaNest works steps">
            {stepperSteps.map((step, index) => {
              const isActive = activeStep === index
              return (
                <button
                  key={step.number}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveStep(index)}
                  className={`flex flex-1 items-start gap-5 p-6 text-left transition ${
                    isActive ? 'bg-[#1E1B4B] text-white' : 'bg-white text-[#1E1B4B] hover:bg-[#F5F3FF]'
                  }`}
                >
                  <span
                    className={`font-display shrink-0 text-3xl font-semibold leading-none ${
                      isActive ? 'text-[#F0E100]' : 'text-[#834DFB]'
                    }`}
                  >
                    {step.number}
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold">{step.title}</h3>
                    <p className={`mt-2 text-sm leading-6 ${isActive ? 'text-[#D4CCF7]' : 'text-[#4C477A]'}`}>
                      {step.detail}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Right column: Live Step Preview Panel */}
          <div className="flex flex-col justify-between border-2 border-[#1E1B4B] bg-white p-6 shadow-[8px_8px_0_0_#834DFB] sm:p-8" role="tabpanel">
            {activeStep === 0 && (
              <div>
                <div className="flex items-center justify-between border-b border-[#D4CCF7] pb-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Step 01 Preview</p>
                    <h3 className="mt-1 text-xl font-extrabold text-[#1E1B4B]">Select your target language</h3>
                  </div>
                  <Compass size={26} className="text-[#834DFB]" />
                </div>
                <p className="mt-4 text-sm text-[#4C477A]">
                  English is available by default, and you can switch your active additional language at any time without losing progress.
                </p>
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {languages.slice(0, 6).map((lang, idx) => (
                    <div
                      key={lang.code}
                      className={`border p-4 ${
                        idx === 0 ? 'border-2 border-[#834DFB] bg-[#F5F3FF]' : 'border-[#D4CCF7] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <img src={`/flags/${lang.flagCode}.svg`} alt="" aria-hidden="true" className="h-5 w-7 shrink-0 object-cover" loading="eager" decoding="async" />
                        {idx === 0 && <CheckCircle size={18} weight="fill" className="text-[#834DFB]" />}
                      </div>
                      <p className="mt-2 text-sm font-extrabold text-[#1E1B4B]">{lang.name}</p>
                      <p className="text-xs text-[#4C477A]">{lang.native}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeStep === 1 && (
              <div>
                <div className="flex items-center justify-between border-b border-[#D4CCF7] pb-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Step 02 Preview</p>
                    <h3 className="mt-1 text-xl font-extrabold text-[#1E1B4B]">Focused lesson & audio examples</h3>
                  </div>
                  <BookOpenText size={26} className="text-[#834DFB]" />
                </div>
                <div className="mt-5 border border-[#D4CCF7] bg-[#F5F3FF] p-5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">German · Everyday Conversations</p>
                  <h4 className="mt-1 text-lg font-extrabold text-[#1E1B4B]">Ordering at a café</h4>
                  <p className="mt-2 text-sm leading-6 text-[#4C477A]">
                    Use <strong className="text-[#1E1B4B]">Ich möchte…</strong> (I would like…) with <strong className="text-[#1E1B4B]">bitte</strong> to make polite requests.
                  </p>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between border border-[#1E1B4B] bg-white px-4 py-3">
                      <span className="font-bold text-[#1E1B4B]">Ich möchte einen Kaffee, bitte.</span>
                      <span className="text-xs font-semibold text-[#4C477A]">I would like a coffee, please.</span>
                    </div>
                    <div className="flex items-center justify-between border border-[#D4CCF7] bg-white px-4 py-3">
                      <span className="font-bold text-[#1E1B4B]">Die Rechnung, bitte.</span>
                      <span className="text-xs font-semibold text-[#4C477A]">The bill, please.</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div>
                <div className="flex items-center justify-between border-b border-[#D4CCF7] pb-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Step 03 Preview</p>
                    <h3 className="mt-1 text-xl font-extrabold text-[#1E1B4B]">Track accuracy, streaks and XP</h3>
                  </div>
                  <ChartLineUp size={26} className="text-[#834DFB]" />
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="border border-[#1E1B4B] bg-[#F0E100] p-4 text-[#1E1B4B]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider">Total XP</span>
                      <Lightning size={18} weight="fill" />
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold">340</p>
                  </div>
                  <div className="border border-[#1E1B4B] bg-[#F0E100] p-4 text-[#1E1B4B]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider">Streak</span>
                      <Flame size={18} weight="fill" />
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold">6 days</p>
                  </div>
                  <div className="border border-[#D4CCF7] bg-[#F5F3FF] p-4 text-[#1E1B4B]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Accuracy</span>
                      <Target size={18} className="text-[#834DFB]" />
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold">92%</p>
                  </div>
                </div>
                <div className="mt-5 border border-[#D4CCF7] bg-[#F9F8FF] p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-[#1E1B4B]">
                    <span>7-Day Practice Activity</span>
                    <span className="text-[#834DFB]">Language-specific</span>
                  </div>
                  <div className="mt-4 flex h-20 items-end gap-2">
                    {[35, 65, 50, 85, 70, 95, 60].map((h, i) => (
                      <div key={i} className="flex-1 bg-[#ECE8FF]">
                        <div className="w-full bg-[#834DFB]" style={{ height: `${h}%` }} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-[#D4CCF7] pt-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4C477A]">
                Step 0{activeStep + 1} of 03
              </span>
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center gap-2 text-sm font-extrabold text-[#834DFB] hover:text-[#6D28D9]"
              >
                Try it with an account <ArrowRight size={16} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CURRICULUM — CONNECTED SIX-STAGE LEARNING PATHWAY */}
      <section id="learning-path" className="border-y-2 border-[#1E1B4B] bg-[#1E1B4B] py-20 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div className="lg:sticky lg:top-28">
              <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#F0E100]"><span className="font-mono text-white/45">03 /</span>A curriculum with direction</p>
              <h2 className="font-display mt-3 text-3xl font-semibold text-white sm:text-4xl">
                From first words to confident communication.
              </h2>
              <p className="mt-5 text-sm leading-7 text-[#D4CCF7]">
                Each language is organised into six progressive stages. Build the basics first, then move into sentence building, reading, writing and practical communication.
              </p>
              <div className="mt-8 inline-flex items-center gap-4 border border-[#834DFB] bg-white/5 px-5 py-4">
                <GraduationCap size={26} className="text-[#F0E100]" />
                <div>
                  <p className="text-sm font-extrabold text-white">Six-stage progression</p>
                  <p className="mt-0.5 text-xs text-[#D4CCF7]">Pre-A1 Foundations through B2–C1+</p>
                </div>
              </div>
            </div>

            {/* Connected vertical pathway */}
            <ol className="relative space-y-6 before:absolute before:bottom-6 before:left-5 before:top-6 before:w-0.5 before:bg-[#834DFB] sm:before:left-6">
              {stages.map((stage, idx) => {
                const Icon = stage.icon
                const isFoundation = idx === 0
                return (
                  <li key={stage.number} className="relative pl-14 sm:pl-16">
                    <span
                      className={`absolute left-0 top-1 grid size-10 place-items-center border-2 text-xs font-extrabold sm:size-12 ${
                        isFoundation
                          ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]'
                          : 'border-[#834DFB] bg-[#1E1B4B] text-white'
                      }`}
                    >
                      {stage.number}
                    </span>
                    <div className="border border-white/20 bg-white/[0.04] p-5 transition hover:border-[#834DFB] hover:bg-white/[0.08]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <Icon size={20} className="text-[#F0E100]" />
                          <h3 className="text-lg font-extrabold text-white">{stage.title}</h3>
                        </div>
                        <span className="border border-[#834DFB] bg-[#834DFB]/20 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                          {stage.level}
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm leading-6 text-[#D4CCF7]">{stage.detail}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* PRACTICE SECTION — INTERACTIVE EXERCISE PLAYGROUND */}
      <section id="practice" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
          <div>
            <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]"><span className="font-mono text-[#1E1B4B]/45">04 /</span>Interactive practice</p>
            <h2 className="font-display mt-3 text-3xl font-semibold text-[#1E1B4B] sm:text-4xl">
              More than reading and remembering.
            </h2>
          </div>
          <p className="max-w-2xl text-sm leading-7 text-[#4C477A]">
            Try all five LinguaNest exercise formats below. This preview is self-contained and lets you test how feedback works before creating an account.
          </p>
        </div>

        {/* Five Exercise Tabs */}
        <div className="mt-10 grid gap-2 sm:grid-cols-2 lg:grid-cols-5" role="tablist" aria-label="Exercise types">
          {practiceTabs.map((tab, idx) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-start gap-3 border-2 p-4 text-left transition ${
                  active
                    ? 'border-[#1E1B4B] bg-[#834DFB] text-white'
                    : 'border-[#1E1B4B] bg-white text-[#1E1B4B] hover:bg-[#ECE8FF]'
                }`}
              >
                <Icon size={20} className={`mt-0.5 shrink-0 ${active ? 'text-[#F0E100]' : 'text-[#834DFB]'}`} />
                <div>
                  <p className={`text-[10px] font-extrabold uppercase tracking-wider ${active ? 'text-[#F0E100]' : 'text-[#4C477A]'}`}>
                    0{idx + 1}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold leading-snug">{tab.title}</p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Interactive Demo Surface */}
        <div className="mt-4 border-2 border-[#1E1B4B] bg-white p-6 shadow-[8px_8px_0_0_#1E1B4B] sm:p-8" role="tabpanel">
          {activeTab === 'mc' && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Multiple choice · French</p>
              <h3 className="mt-2 text-xl font-extrabold text-[#1E1B4B]">Which French word means “cheese”?</h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {['le pain', 'le fromage', 'la pomme', 'le lait'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => { setDemoMcChoice(opt); setDemoMcChecked(false) }}
                    className={`border-2 px-4 py-3 text-left text-sm font-bold transition ${
                      demoMcChoice === opt
                        ? 'border-[#834DFB] bg-[#EDE9FE] text-[#1E1B4B]'
                        : 'border-[#D4CCF7] bg-[#F9F8FF] text-[#1E1B4B] hover:border-[#834DFB]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!demoMcChoice}
                  onClick={() => setDemoMcChecked(true)}
                  className="ln-primary-action px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"
                >
                  Check answer
                </button>
                {demoMcChecked && (
                  <p className={`border px-4 py-2 text-sm font-bold ${
                    demoMcChoice === 'le fromage'
                      ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]'
                      : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                  }`}>
                    {demoMcChoice === 'le fromage'
                      ? 'Correct — “le fromage” means cheese.'
                      : 'Not quite. Hint: look for the word used for cheese (“le fromage”).'}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'fib' && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Fill in the blank · Spanish</p>
              <h3 className="mt-2 text-xl font-extrabold text-[#1E1B4B]">Type the Spanish word for “Hello”:</h3>
              <input
                value={demoFibInput}
                onChange={(e) => { setDemoFibInput(e.target.value); setDemoFibChecked(false) }}
                placeholder="Type your answer (e.g. hola)"
                aria-label="Spanish word for Hello"
                className="mt-4 w-full max-w-md border-2 border-[#1E1B4B] bg-[#F9F8FF] px-4 py-3 text-sm font-semibold text-[#1E1B4B]"
              />
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!demoFibInput.trim()}
                  onClick={() => setDemoFibChecked(true)}
                  className="ln-primary-action px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"
                >
                  Check answer
                </button>
                {demoFibChecked && (
                  <p className={`border px-4 py-2 text-sm font-bold ${
                    demoFibInput.trim().toLowerCase() === 'hola'
                      ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]'
                      : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                  }`}>
                    {demoFibInput.trim().toLowerCase() === 'hola'
                      ? 'Correct — “Hola” is the common Spanish greeting meaning hello.'
                      : 'Not quite. Hint: it starts with a silent “h” — hola.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'listen' && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Listening · Spanish</p>
              <h3 className="mt-2 text-xl font-extrabold text-[#1E1B4B]">Listen to the vowel sound and choose what you hear:</h3>
              <button
                type="button"
                onClick={() => void playDemoAudio('a', 'es')}
                className="mt-4 inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#F5F3FF] px-4 py-2.5 text-sm font-extrabold text-[#1E1B4B] hover:bg-[#ECE8FF]"
              >
                <Play size={16} weight="fill" /> Play Spanish “a”
              </button>
              {demoListenNote && <p className="mt-2 text-xs font-medium text-[#4C477A]">{demoListenNote}</p>}
              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                {['a', 'e', 'i', 'o'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => { setDemoListenChoice(opt); setDemoListenChecked(false) }}
                    className={`border-2 px-4 py-3 text-center text-base font-extrabold ${
                      demoListenChoice === opt
                        ? 'border-[#834DFB] bg-[#EDE9FE] text-[#1E1B4B]'
                        : 'border-[#D4CCF7] bg-[#F9F8FF] text-[#1E1B4B] hover:border-[#834DFB]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!demoListenChoice}
                  onClick={() => setDemoListenChecked(true)}
                  className="ln-primary-action px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"
                >
                  Check answer
                </button>
                {demoListenChecked && (
                  <p className={`border px-4 py-2 text-sm font-bold ${
                    demoListenChoice === 'a'
                      ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]'
                      : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                  }`}>
                    {demoListenChoice === 'a'
                      ? 'Correct — the Spanish vowel “a” has a clear /a/ sound, as in casa.'
                      : 'Not quite. Listen again for the open /a/ sound.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'match' && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Matching pairs · French</p>
              <h3 className="mt-2 text-xl font-extrabold text-[#1E1B4B]">Match each French expression with its English meaning:</h3>
              <div className="mt-4 space-y-3">
                {['bonjour', 'merci', 'au revoir'].map((left) => (
                  <div key={left} className="grid gap-3 border border-[#D4CCF7] bg-[#F9F8FF] p-3 sm:grid-cols-2 sm:items-center">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1E1B4B]">{left}</span>
                      <button
                        type="button"
                        onClick={() => void playDemoAudio(left, 'fr')}
                        aria-label={`Hear ${left}`}
                        className="p-1.5 text-[#834DFB] hover:bg-[#EDE9FE]"
                      >
                        <SpeakerHigh size={17} />
                      </button>
                    </div>
                    <CustomSelect
                      ariaLabel={`Meaning for ${left}`}
                      value={demoMatches[left] ?? ''}
                      onChange={(value) => {
                        setDemoMatches((curr) => ({ ...curr, [left]: value }))
                        setDemoMatchChecked(false)
                      }}
                      options={[{value:'',label:'Choose a meaning'},{value:'hello',label:'hello'},{value:'thank you',label:'thank you'},{value:'goodbye',label:'goodbye'}]}
                      compact
                    />
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!demoMatches.bonjour || !demoMatches.merci || !demoMatches['au revoir']}
                  onClick={() => setDemoMatchChecked(true)}
                  className="ln-primary-action px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"
                >
                  Check answer
                </button>
                {demoMatchChecked && (
                  <p className={`border px-4 py-2 text-sm font-bold ${
                    demoMatches.bonjour === 'hello' && demoMatches.merci === 'thank you' && demoMatches['au revoir'] === 'goodbye'
                      ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]'
                      : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                  }`}>
                    {demoMatches.bonjour === 'hello' && demoMatches.merci === 'thank you' && demoMatches['au revoir'] === 'goodbye'
                      ? 'Correct — all three expressions are matched.'
                      : 'Not quite. Bonjour = hello, merci = thank you, au revoir = goodbye.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'order' && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Sentence arrangement · French</p>
              <h3 className="mt-2 text-xl font-extrabold text-[#1E1B4B]">Arrange the tokens to say “My name is Lina.”</h3>
              <div className="mt-4 flex min-h-14 flex-wrap gap-2 border-2 border-dashed border-[#834DFB] bg-[#F5F3FF] p-3">
                {demoOrderTokens.map((tok, i) => (
                  <button
                    key={`${tok}-${i}`}
                    type="button"
                    onClick={() => {
                      setDemoOrderTokens((curr) => curr.filter((_, idx) => idx !== i))
                      setDemoOrderChecked(false)
                    }}
                    className="border border-[#1E1B4B] bg-[#F0E100] px-3 py-1.5 text-sm font-bold text-[#1E1B4B]"
                  >
                    {tok} ×
                  </button>
                ))}
                {demoOrderTokens.length === 0 && (
                  <span className="text-sm text-[#4C477A]">Click tokens below to build your sentence.</span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {sentenceBank.map((tok) => {
                  const used = demoOrderTokens.includes(tok)
                  return (
                    <button
                      key={tok}
                      type="button"
                      disabled={used}
                      onClick={() => {
                        setDemoOrderTokens((curr) => [...curr, tok])
                        setDemoOrderChecked(false)
                      }}
                      className="border-2 border-[#1E1B4B] bg-white px-3.5 py-2 text-sm font-bold text-[#1E1B4B] hover:bg-[#ECE8FF] disabled:opacity-40"
                    >
                      {tok}
                    </button>
                  )
                })}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={demoOrderTokens.length !== sentenceBank.length}
                  onClick={() => setDemoOrderChecked(true)}
                  className="ln-primary-action px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"
                >
                  Check answer
                </button>
                {demoOrderChecked && (
                  <p className={`border px-4 py-2 text-sm font-bold ${
                    JSON.stringify(demoOrderTokens) === JSON.stringify(['Je', 'm’appelle', 'Lina', '.'])
                      ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]'
                      : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                  }`}>
                    {JSON.stringify(demoOrderTokens) === JSON.stringify(['Je', 'm’appelle', 'Lina', '.'])
                      ? 'Correct — “Je m’appelle Lina.”'
                      : 'Not quite. Start with the subject pronoun “Je”.'}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* PRODUCT APPROACH — BORDERLESS EDITORIAL FEATURE ROWS */}
      <section id="why-linguanest" className="border-t-2 border-[#1E1B4B] bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]"><span className="font-mono text-[#1E1B4B]/45">05 /</span>The LinguaNest approach</p>
            <h2 className="font-display mt-3 text-3xl font-semibold text-[#1E1B4B] sm:text-4xl">
              A thoughtful way to build a lasting skill.
            </h2>
          </div>

          <div className="mt-12 divide-y-2 divide-[#1E1B4B] border-y-2 border-[#1E1B4B]">
            {approachRows.map((row) => (
              <article
                key={row.number}
                className="grid gap-4 py-8 md:grid-cols-[120px_1fr_1.15fr] md:items-baseline md:gap-8"
              >
                <span className="font-display text-4xl font-semibold text-[#834DFB]">{row.number}</span>
                <h3 className="text-xl font-extrabold text-[#1E1B4B]">{row.title}</h3>
                <p className="text-sm leading-7 text-[#4C477A] sm:text-base">{row.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-[#F5F3FF] px-5 pb-20 pt-20 sm:px-8 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-7xl border-2 border-[#1E1B4B] bg-[#1E1B4B] px-6 py-14 text-center text-white shadow-[10px_10px_0_0_#834DFB] sm:px-12 sm:py-16">
          <p className="flex items-center justify-center gap-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[#F0E100]"><span className="font-mono text-white/45">06 /</span>Your next chapter starts here</p>
          <h2 className="font-display mx-auto mt-4 max-w-2xl text-3xl font-semibold text-white sm:text-5xl">
            Make room for a new language.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#D4CCF7] sm:text-base">
            Choose a language, follow a clear path and turn a little practice into meaningful progress.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onGetStarted}
              className="ln-primary-action inline-flex items-center gap-3 px-7 py-4 text-sm font-extrabold uppercase tracking-wider"
            >
              Create your account <ArrowRight size={18} weight="bold" />
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="border-2 border-white/40 px-7 py-4 text-sm font-extrabold uppercase tracking-wider text-white transition hover:border-[#F0E100] hover:text-[#F0E100]"
            >
              Sign in
            </button>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 border-t border-white/15 pt-8">
            {languages.map((lang) => (
              <span
                key={`cta-${lang.code}`}
                className="inline-flex items-center gap-1.5 border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#D4CCF7]"
              >
                <span aria-hidden="true">{lang.flag}</span> {lang.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* EXTENDED FOOTER */}
      <footer className="border-t-4 border-[#834DFB] bg-[#1E1B4B] text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] lg:gap-8">
            {/* A. Brand column */}
            <div className="sm:col-span-2 lg:col-span-1">
              <a href="#top" className="inline-flex items-center gap-3 font-extrabold tracking-tight text-white">
                <span className="grid size-10 place-items-center border-2 border-[#F0E100] bg-[#834DFB] text-white">
                  <BookOpenText size={20} weight="bold" />
                </span>
                <span className="font-display text-2xl font-semibold">LinguaNest</span>
              </a>
              <p className="mt-4 max-w-sm text-sm leading-6 text-[#D4CCF7]">
                A structured language-learning platform built around progressive stages, practical exercises and lasting communication skills.
              </p>
              <p className="mt-4 inline-block border border-[#F0E100] bg-[#F0E100]/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#F0E100]">
                Learn. Practise. Communicate.
              </p>
              <div className="mt-5 flex flex-wrap gap-2" aria-label="Supported languages">
                {languages.map((lang) => (
                  <span
                    key={`footer-${lang.code}`}
                    title={lang.name}
                    className="inline-flex items-center gap-1 border border-white/20 bg-white/5 px-2 py-1 text-xs font-medium text-[#D4CCF7]"
                  >
                    <span aria-hidden="true">{lang.flag}</span>
                    <span className="sr-only">{lang.name}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* B. Explore column */}
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F0E100]">Explore</h2>
              <ul className="mt-4 space-y-3 text-sm font-medium text-[#D4CCF7]">
                <li>
                  <a href="#languages" className="transition hover:text-white focus-visible:text-white">Languages</a>
                </li>
                <li>
                  <a href="#how-it-works" className="transition hover:text-white focus-visible:text-white">How it works</a>
                </li>
                <li>
                  <a href="#learning-path" className="transition hover:text-white focus-visible:text-white">Learning path</a>
                </li>
                <li>
                  <a href="#practice" className="transition hover:text-white focus-visible:text-white">Practice</a>
                </li>
                <li>
                  <a href="#why-linguanest" className="transition hover:text-white focus-visible:text-white">The LinguaNest approach</a>
                </li>
              </ul>
            </div>

            {/* C. Learning column (non-clickable skill areas — no dedicated public routes yet) */}
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F0E100]">Learning</h2>
              <ul className="mt-4 space-y-3 text-sm font-medium text-[#D4CCF7]">
                {['Vocabulary', 'Grammar', 'Listening', 'Reading', 'Writing'].map((skill) => (
                  <li key={skill} className="flex items-center justify-between gap-2">
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[11px] leading-5 text-[#A59EE0]">
                Available inside your learner workspace across guided stages.
              </p>
            </div>

            {/* D. Account column */}
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F0E100]">Account</h2>
              <ul className="mt-4 space-y-3 text-sm font-medium text-[#D4CCF7]">
                <li>
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="text-left font-semibold text-white underline decoration-[#834DFB] underline-offset-4 transition hover:text-[#F0E100]"
                  >
                    Create account
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="text-left transition hover:text-white"
                  >
                    Sign in
                  </button>
                </li>
                {isAuthenticated && onDashboard && (
                  <li>
                    <button
                      type="button"
                      onClick={onDashboard}
                      className="text-left font-semibold text-[#F0E100] transition hover:underline"
                    >
                      Dashboard
                    </button>
                  </li>
                )}
              </ul>
            </div>

            {/* E. Information column (only verified destinations; no fabricated URLs/emails) */}
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F0E100]">Information</h2>
              <ul className="mt-4 space-y-3 text-sm font-medium text-[#D4CCF7]">
                <li>
                  <a href="#why-linguanest" className="transition hover:text-white focus-visible:text-white">
                    About our approach
                  </a>
                </li>
                <li className="flex items-center justify-between gap-2 text-[#A59EE0]">
                  <span>Contact</span>
                  <span className="border border-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">Planned</span>
                </li>
                <li className="flex items-center justify-between gap-2 text-[#A59EE0]">
                  <span>Privacy Policy</span>
                  <span className="border border-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">Planned</span>
                </li>
                <li className="flex items-center justify-between gap-2 text-[#A59EE0]">
                  <span>Terms of Service</span>
                  <span className="border border-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">Planned</span>
                </li>
              </ul>
            </div>
          </div>

          {/* F. Footer bottom bar */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-8 text-xs text-[#D4CCF7]">
            <p>© {new Date().getFullYear()} LinguaNest. All rights reserved.</p>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#A59EE0]">
              Built for focused language learning
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
