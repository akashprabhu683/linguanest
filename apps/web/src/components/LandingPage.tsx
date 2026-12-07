import {
  ArrowRight,
  BookOpenText,
  Brain,
  ChartLineUp,
  CheckCircle,
  Compass,
  GraduationCap,
  Headphones,
  Lightning,
  ListChecks,
  Sparkle,
  Target,
  Trophy,
} from '@phosphor-icons/react'

type LandingPageProps = {
  onGetStarted: () => void
  onSignIn: () => void
}

const languages = [
  { flag: '🇫🇷', name: 'French', native: 'Français' },
  { flag: '🇩🇪', name: 'German', native: 'Deutsch' },
  { flag: '🇪🇸', name: 'Spanish', native: 'Español' },
  { flag: '🇯🇵', name: 'Japanese', native: '日本語' },
  { flag: '🇰🇷', name: 'Korean', native: '한국어' },
  { flag: '🌺', name: 'Tamil', native: 'தமிழ்' },
  { flag: '🇮🇳', name: 'Hindi', native: 'हिन्दी' },
  { flag: '🇨🇳', name: 'Chinese', native: '中文' },
  { flag: '🇸🇦', name: 'Arabic', native: 'العربية' },
]

const stages = [
  { number: '01', title: 'Foundations', level: 'Pre-A1', detail: 'Letters, sounds, spelling and your first words.', icon: BookOpenText },
  { number: '02', title: 'Words & vocabulary', level: 'A1', detail: 'Build a useful vocabulary for everyday topics.', icon: Brain },
  { number: '03', title: 'Grammar & sentences', level: 'A1–A2', detail: 'Turn words into clear statements and questions.', icon: ListChecks },
  { number: '04', title: 'Reading & writing', level: 'A2–B1', detail: 'Understand passages and express complete ideas.', icon: BookOpenText },
  { number: '05', title: 'Communication', level: 'B1–B2', detail: 'Practise listening and real-life conversations.', icon: Headphones },
  { number: '06', title: 'Fluency & mastery', level: 'B2–C1+', detail: 'Develop flexible, confident communication.', icon: Trophy },
]

const practiceTypes = [
  { title: 'Choose with purpose', detail: 'Multiple-choice questions reinforce meaning and usage.', icon: Target },
  { title: 'Complete the thought', detail: 'Fill-in exercises help you recall words in context.', icon: Brain },
  { title: 'Train your ear', detail: 'Listening practice connects written words with sound.', icon: Headphones },
  { title: 'Connect the meaning', detail: 'Matching tasks build links between words and definitions.', icon: Compass },
  { title: 'Build the sentence', detail: 'Put words in order and practise natural sentence structure.', icon: ListChecks },
]

export function LandingPage({ onGetStarted, onSignIn }: LandingPageProps) {
  return (
    <div className="overflow-hidden">
      <section id="top" className="relative isolate">
        <div className="pointer-events-none absolute -right-40 top-8 -z-10 size-[34rem] rounded-full bg-[#dceee3]/70 blur-3xl" />
        <div className="pointer-events-none absolute -left-48 bottom-0 -z-10 size-[30rem] rounded-full bg-[#f8dfd4]/60 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-8 lg:pb-28 lg:pt-20">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#cfe2d6] bg-white/85 px-4 py-2 text-xs font-bold uppercase tracking-[0.13em] text-[#176B73] shadow-sm">
              <Sparkle size={15} weight="fill" className="text-[#FF6B4A]" />
              A clearer path to a new language
            </div>
            <h1 className="mt-7 max-w-2xl text-[2.85rem] font-extrabold leading-[1.06] tracking-[-0.055em] text-[#173B3D] sm:text-6xl lg:text-[4.35rem]">
              Learn a language.
              <span className="mt-1 block text-[#176B73]">Open up a world.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-[#52665F] sm:text-lg">
              Go beyond memorising words. Build real language skills through guided lessons, practical exercises and a learning path that grows with you.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onGetStarted} className="ln-primary-action inline-flex items-center gap-3 rounded-full px-6 py-4 text-sm font-extrabold shadow-[0_12px_28px_-14px_rgba(255,107,74,0.8)] transition hover:-translate-y-0.5">
                Start learning <ArrowRight size={18} weight="bold" />
              </button>
              <a href="#how-it-works" className="inline-flex items-center gap-2 rounded-full border border-[#cbdcd1] bg-white/80 px-6 py-4 text-sm font-bold text-[#176B73] transition hover:border-[#176B73] hover:bg-white">
                Explore the experience
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-[#52665F]">
              <span className="inline-flex items-center gap-2"><CheckCircle size={17} weight="fill" className="text-[#176B73]" /> 9 languages to explore</span>
              <span className="inline-flex items-center gap-2"><CheckCircle size={17} weight="fill" className="text-[#176B73]" /> 6 guided learning stages</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[590px] pb-8 pt-3 sm:pb-12">
            <div className="absolute left-[12%] top-[8%] size-20 rounded-full border border-dashed border-[#9cc8b2]" />
            <div className="absolute right-[10%] top-[12%] size-12 rounded-full bg-[#FF6B4A]/15" />
            <div className="absolute bottom-[7%] left-[15%] size-28 rounded-full bg-[#d9eee1]/80 blur-xl" />
            <div className="relative mx-auto aspect-[1.08/1] w-full max-w-[520px] rounded-[2.8rem] border border-[#d9e7dc] bg-gradient-to-br from-[#edf6ed] via-[#e5f1e8] to-[#f9e9df] p-5 shadow-[0_30px_80px_-38px_rgba(23,75,70,0.35)] sm:p-8">
              <div className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80" />
              <div className="absolute left-1/2 top-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#a8cdb8]" />
              <div className="absolute left-[8%] top-[9%] rounded-2xl bg-white px-3 py-2 text-xs font-bold text-[#176B73] shadow-lg shadow-[#315e4c]/10 sm:px-4 sm:py-3">
                <span className="mr-2">🇫🇷</span> Bonjour!
              </div>
              <div className="absolute right-[7%] top-[23%] rounded-2xl bg-[#173B3D] px-3 py-2 text-xs font-bold text-white shadow-lg sm:px-4 sm:py-3">
                <span className="mr-2">🇯🇵</span> こんにちは
              </div>
              <div className="absolute bottom-[14%] left-[5%] rounded-2xl border border-[#f2d4c8] bg-white px-3 py-2 text-xs font-bold text-[#9c513e] shadow-lg sm:px-4 sm:py-3">
                <span className="mr-2">🇪🇸</span> ¡Vamos!
              </div>
              <div className="absolute bottom-[9%] right-[7%] rounded-2xl bg-[#FF6B4A] px-3 py-2 text-xs font-extrabold text-[#173B3D] shadow-lg sm:px-4 sm:py-3">
                Small steps. Big progress.
              </div>

              <div className="absolute left-1/2 top-1/2 w-[62%] -translate-x-1/2 -translate-y-1/2 rotate-[-4deg] rounded-[2rem] border border-white bg-white p-4 shadow-[0_24px_55px_-24px_rgba(20,63,67,0.4)] sm:p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid size-9 place-items-center rounded-xl bg-[#e8f3eb] text-[#176B73]"><BookOpenText size={20} weight="bold" /></span>
                    <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#82928a]">Your learning path</p><p className="text-xs font-extrabold text-[#173B3D] sm:text-sm">French · Beginner</p></div>
                  </div>
                  <span className="rounded-full bg-[#fff0e9] px-2 py-1 text-[9px] font-extrabold text-[#b45139]">LESSON 04</span>
                </div>
                <div className="mt-5 rounded-2xl bg-[#f7f8f3] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928a]">Today’s practice</p>
                  <p className="mt-2 text-lg font-extrabold text-[#173B3D] sm:text-xl">Build your first sentence</p>
                  <p className="mt-1 text-xs leading-5 text-[#6b7b73]">Put the words in the right order.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {['Je', 'parle', 'français'].map((word) => <span key={word} className="rounded-lg border border-[#dce8df] bg-white px-3 py-2 text-xs font-bold text-[#176B73] shadow-sm">{word}</span>)}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-[#75877e]">Your progress</span>
                  <span className="text-[10px] font-extrabold text-[#176B73]">4 of 6 stages</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e9eee8]"><div className="h-full w-[68%] rounded-full bg-[#176B73]" /></div>
              </div>

              <div className="absolute -left-2 top-[43%] flex items-center gap-2 rounded-2xl border border-[#dce9df] bg-white px-3 py-3 shadow-xl shadow-[#315e4c]/10 sm:-left-7 sm:px-4">
                <span className="grid size-9 place-items-center rounded-xl bg-[#fff0e9] text-[#d45d40]"><Lightning size={19} weight="fill" /></span>
                <div><p className="text-[10px] font-bold text-[#7c8b83]">Practice streak</p><p className="text-xs font-extrabold text-[#173B3D]">Keep it going</p></div>
              </div>
              <div className="absolute -right-2 bottom-[34%] flex items-center gap-2 rounded-2xl border border-[#dce9df] bg-white px-3 py-3 shadow-xl shadow-[#315e4c]/10 sm:-right-7 sm:px-4">
                <span className="grid size-9 place-items-center rounded-xl bg-[#e8f3eb] text-[#176B73]"><CheckCircle size={20} weight="fill" /></span>
                <div><p className="text-[10px] font-bold text-[#7c8b83]">Lesson feedback</p><p className="text-xs font-extrabold text-[#173B3D]">Learn as you go</p></div>
              </div>
            </div>
            <div className="mt-4 text-center text-[11px] font-medium text-[#71847a]">A preview of the guided learning experience</div>
          </div>
        </div>
      </section>

      <section id="languages" className="border-y border-[#e2e9df] bg-white/75 py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#176B73]">Choose your next language</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#173B3D] sm:text-3xl">Nine languages. One place to grow.</h2></div>
            <p className="max-w-md text-sm leading-6 text-[#66776e]">Explore languages with their own learning paths, lessons and practice activities.</p>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
            {languages.map((language) => (
              <div key={language.name} className="rounded-2xl border border-[#e4ebe3] bg-[#fbfcf8] px-3 py-4 text-center transition hover:-translate-y-1 hover:border-[#a9cdb8] hover:shadow-lg hover:shadow-[#315e4c]/5">
                <span className="text-2xl">{language.flag}</span>
                <p className="mt-2 text-xs font-extrabold text-[#294b46]">{language.name}</p>
                <p className="mt-1 text-[10px] text-[#7a8a82]">{language.native}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#176B73]">How LinguaNest works</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#173B3D] sm:text-4xl">A learning routine that makes sense.</h2>
          <p className="mt-4 text-base leading-7 text-[#66776e]">Know what to learn, practise what you understand, and see how far you have come.</p>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { n: '01', title: 'Choose a language', detail: 'Start with the language you want to learn and follow a structured route from the foundations onward.', icon: Compass, tone: 'bg-[#e8f3eb] text-[#176B73]' },
            { n: '02', title: 'Learn in small steps', detail: 'Work through focused lessons that introduce vocabulary, grammar, reading and communication skills.', icon: BookOpenText, tone: 'bg-[#fff0e9] text-[#c65b40]' },
            { n: '03', title: 'Practise and progress', detail: 'Answer interactive exercises, review explanations and keep track of completed learning.', icon: ChartLineUp, tone: 'bg-[#eaf0f8] text-[#426b91]' },
          ].map((item) => {
            const Icon = item.icon
            return <article key={item.n} className="relative rounded-[1.7rem] border border-[#e1e9e1] bg-white p-7 shadow-[0_18px_45px_-35px_rgba(23,59,61,0.35)]">
              <div className="flex items-center justify-between"><span className={`grid size-12 place-items-center rounded-2xl ${item.tone}`}><Icon size={25} weight="duotone" /></span><span className="text-sm font-extrabold tracking-widest text-[#c0ccc3]">{item.n}</span></div>
              <h3 className="mt-6 text-xl font-extrabold text-[#173B3D]">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-[#66776e]">{item.detail}</p>
            </article>
          })}
        </div>
      </section>

      <section id="learning-path" className="bg-[#173B3D] py-20 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:items-start">
            <div className="lg:sticky lg:top-28">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#9ed1bc]">A curriculum with direction</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">From first words to confident communication.</h2>
              <p className="mt-5 text-sm leading-7 text-[#d0e1d7]">Each language is organised into six progressive stages. Build the basics first, then move into sentence building, reading, writing and practical communication.</p>
              <div className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3">
                <GraduationCap size={25} className="text-[#FF8B70]" />
                <div><p className="text-sm font-extrabold">95 lessons per language</p><p className="mt-0.5 text-xs text-[#b8d0c4]">Across six learning stages</p></div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {stages.map((stage) => {
                const Icon = stage.icon
                return <article key={stage.number} className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 transition hover:border-[#80bda5]/50 hover:bg-white/[0.09]">
                  <div className="flex items-center justify-between"><span className="grid size-10 place-items-center rounded-xl bg-[#d6eee0]/10 text-[#a9d9c2]"><Icon size={21} weight="duotone" /></span><span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-extrabold tracking-wider text-[#c6ded1]">{stage.level}</span></div>
                  <p className="mt-4 text-[10px] font-extrabold tracking-[0.15em] text-[#FF8B70]">STAGE {stage.number}</p>
                  <h3 className="mt-1 text-base font-extrabold">{stage.title}</h3>
                  <p className="mt-2 text-xs leading-6 text-[#c4d7cc]">{stage.detail}</p>
                </article>
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="practice" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#176B73]">Practice with variety</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#173B3D] sm:text-4xl">More than reading and remembering.</h2></div>
          <p className="max-w-2xl text-sm leading-7 text-[#66776e]">Language skills grow when you use them. LinguaNest brings different exercise styles into the lesson flow, with feedback to help you understand what to improve.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {practiceTypes.map((item, index) => {
            const Icon = item.icon
            return <article key={item.title} className="rounded-2xl border border-[#e0e9e1] bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#315e4c]/5">
              <span className={`grid size-11 place-items-center rounded-xl ${index % 2 === 0 ? 'bg-[#e8f3eb] text-[#176B73]' : 'bg-[#fff0e9] text-[#c65b40]'}`}><Icon size={22} weight="duotone" /></span>
              <h3 className="mt-5 text-sm font-extrabold text-[#173B3D]">{item.title}</h3>
              <p className="mt-2 text-xs leading-6 text-[#718078]">{item.detail}</p>
            </article>
          })}
        </div>
      </section>

      <section id="progress" className="bg-[#edf4ed] py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <div className="rounded-[2rem] border border-[#d8e5da] bg-white p-5 shadow-[0_28px_70px_-38px_rgba(23,59,61,0.35)] sm:p-7">
              <div className="flex items-center justify-between border-b border-[#edf1eb] pb-5"><div><p className="text-[10px] font-extrabold uppercase tracking-widest text-[#82928a]">Learning overview</p><h3 className="mt-1 text-lg font-extrabold text-[#173B3D]">Your progress, in one place</h3></div><span className="grid size-10 place-items-center rounded-xl bg-[#e8f3eb] text-[#176B73]"><ChartLineUp size={22} /></span></div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#f6f8f3] p-4"><p className="text-[10px] font-bold text-[#82928a]">Learning path</p><p className="mt-2 text-2xl font-extrabold text-[#173B3D]">06</p><p className="text-[10px] text-[#718078]">progressive stages</p></div>
                <div className="rounded-2xl bg-[#fff3ed] p-4"><p className="text-[10px] font-bold text-[#9d796e]">Practice</p><p className="mt-2 text-2xl font-extrabold text-[#173B3D]">05</p><p className="text-[10px] text-[#8c756d]">exercise formats</p></div>
              </div>
              <div className="mt-5 rounded-2xl border border-[#e8eee7] p-4">
                <div className="flex items-center justify-between"><p className="text-xs font-extrabold text-[#294b46]">Stage checkpoints</p><p className="text-[10px] font-bold text-[#176B73]">Track your learning</p></div>
                <div className="mt-4 flex items-center gap-2">
                  {stages.map((stage, index) => <div key={stage.number} className="min-w-0 flex-1 text-center"><span className={`mx-auto grid size-7 place-items-center rounded-full text-[10px] font-extrabold ${index < 2 ? 'bg-[#176B73] text-white' : 'bg-[#e8eee8] text-[#718078]'}`}>{index < 2 ? '✓' : index + 1}</span><span className="mt-2 hidden truncate text-[9px] font-semibold text-[#718078] sm:block">{stage.title.split(' ')[0]}</span></div>)}
                </div>
                <div className="mt-4 h-2 rounded-full bg-[#e9eee8]"><div className="h-full w-1/3 rounded-full bg-[#176B73]" /></div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#f7f8f4] p-3"><span className="grid size-9 place-items-center rounded-xl bg-[#e8f3eb] text-[#176B73]"><CheckCircle size={19} weight="fill" /></span><p className="text-xs font-semibold leading-5 text-[#52665F]">Lesson results and explanations help you learn from each attempt.</p></div>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#176B73]">Progress you can follow</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#173B3D] sm:text-4xl">See the learning add up.</h2>
            <p className="mt-5 text-sm leading-7 text-[#66776e]">Your learning space brings your course, completed lessons, progress insights and rewards together. You can focus on the next useful step instead of wondering what to do next.</p>
            <ul className="mt-7 space-y-3">
              {['See completed lessons and learning checkpoints', 'Review performance through progress analytics', 'Earn rewards as you keep moving forward', 'Return to your selected language and continue'].map((item) => <li key={item} className="flex items-start gap-3 text-sm font-semibold text-[#405d54]"><CheckCircle size={19} weight="fill" className="mt-0.5 shrink-0 text-[#176B73]" />{item}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section id="why-linguanest" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#176B73]">The LinguaNest approach</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#173B3D] sm:text-4xl">A thoughtful way to build a lasting skill.</h2></div>
        <div className="mt-11 grid gap-5 md:grid-cols-3">
          <article className="rounded-[1.7rem] border border-[#e1e9e1] bg-white p-7"><span className="grid size-12 place-items-center rounded-2xl bg-[#e8f3eb] text-[#176B73]"><Compass size={25} /></span><h3 className="mt-5 text-lg font-extrabold text-[#173B3D]">A route, not a random list</h3><p className="mt-2 text-sm leading-7 text-[#66776e]">Lessons are organised into stages so foundational knowledge supports the skills that come next.</p></article>
          <article className="rounded-[1.7rem] border border-[#e1e9e1] bg-white p-7"><span className="grid size-12 place-items-center rounded-2xl bg-[#fff0e9] text-[#c65b40]"><Brain size={25} /></span><h3 className="mt-5 text-lg font-extrabold text-[#173B3D]">Understand, then practise</h3><p className="mt-2 text-sm leading-7 text-[#66776e]">Mix learning content with different exercise formats and explanations that make mistakes useful.</p></article>
          <article className="rounded-[1.7rem] border border-[#e1e9e1] bg-white p-7"><span className="grid size-12 place-items-center rounded-2xl bg-[#eaf0f8] text-[#426b91]"><ChartLineUp size={25} /></span><h3 className="mt-5 text-lg font-extrabold text-[#173B3D]">Your learning stays connected</h3><p className="mt-2 text-sm leading-7 text-[#66776e]">Your account brings language selection, lesson progress, vocabulary and learning insights into one space.</p></article>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 lg:pb-24">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-[#176B73] px-7 py-14 text-center text-white sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -left-16 -top-24 size-72 rounded-full border-[36px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-40 -right-12 size-96 rounded-full border-[52px] border-white/5" />
          <div className="relative mx-auto max-w-2xl">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white/10 text-[#FF9A80]"><Sparkle size={27} weight="fill" /></span>
            <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.16em] text-[#bce1d0]">Your next chapter starts here</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Make room for a new language.</h2>
            <p className="mt-4 text-sm leading-7 text-[#d8ebe1]">Choose a language, follow a clear path and turn a little practice into meaningful progress.</p>
            <button type="button" onClick={onGetStarted} className="ln-primary-action mt-8 inline-flex items-center gap-3 rounded-full px-7 py-4 text-sm font-extrabold shadow-lg transition hover:-translate-y-0.5">Create your free account <ArrowRight size={18} weight="bold" /></button>
            <p className="mt-4 text-xs text-[#c2ded0]">Already learning with us? <button type="button" onClick={onSignIn} className="font-extrabold text-white underline decoration-[#FF9A80] underline-offset-4">Sign in</button></p>
          </div>
        </div>
      </section>
    </div>
  )
}
