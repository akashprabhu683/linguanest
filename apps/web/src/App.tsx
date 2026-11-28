import { BookOpenText, GlobeHemisphereWest, GraduationCap, Sparkle } from '@phosphor-icons/react'

const languages = ['French', 'German', 'Spanish', 'Japanese', 'Korean', 'Tamil', 'Hindi', 'Chinese', 'Arabic']

export default function App() {
  return (
    <main className="min-h-screen bg-[#faf8f2] text-[#20383a]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <a href="/" className="flex items-center gap-3 font-bold tracking-tight">
          <span className="grid size-10 place-items-center rounded-2xl bg-[#143f43] text-[#d5f0e6]"><BookOpenText size={22} weight="bold" /></span>
          <span className="text-xl">LinguaNest</span>
        </a>
        <nav className="flex items-center gap-3">
          <a href="#languages" className="hidden text-sm font-semibold text-[#52616b] sm:block">Explore languages</a>
          <a href="#get-started" className="rounded-full bg-[#143f43] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#20565a]">Get started</a>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-12 md:grid-cols-[1.1fr_0.9fr] md:pb-28 md:pt-20">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d5e6dc] bg-white px-4 py-2 text-sm font-semibold text-[#28645c]"><Sparkle size={16} weight="fill" /> Your next language starts here</div>
          <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl">A new language.<br /><span className="text-[#398078]">A wider world.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-[#52616b]">Build real-world language skills through focused lessons, useful vocabulary, and practice that keeps you moving forward.</p>
          <div id="get-started" className="mt-9 flex flex-wrap gap-3">
            <a href="#languages" className="rounded-full bg-[#e87961] px-7 py-4 font-bold text-white shadow-sm transition hover:bg-[#d96850]">Choose your language</a>
            <a href="#how-it-works" className="rounded-full border border-[#d7dfd9] bg-white px-7 py-4 font-bold text-[#25484a] hover:bg-[#f2f5ef]">How it works</a>
          </div>
          <p className="mt-5 text-sm text-[#75817f]">English interface · Learn one additional language at a time</p>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -right-4 -top-5 size-28 rounded-full bg-[#f5d8c9] blur-2xl" />
          <div className="relative rounded-[2rem] border border-[#e7e7dd] bg-white p-6 shadow-[0_24px_80px_-35px_rgba(20,63,67,0.3)] sm:p-8">
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-semibold text-[#778582]">YOUR LEARNING SPACE</p><h2 className="mt-1 text-2xl font-bold">Small steps, daily.</h2></div>
              <span className="grid size-12 place-items-center rounded-2xl bg-[#e4f3eb] text-[#28645c]"><GraduationCap size={26} weight="duotone" /></span>
            </div>
            <div className="mt-8 rounded-2xl bg-[#f3f7f1] p-5">
              <div className="flex items-center justify-between text-sm"><span className="font-bold">Your first lesson</span><span className="text-[#75817f]">5–10 min</span></div>
              <p className="mt-2 text-2xl font-bold">Bonjour !</p>
              <p className="mt-1 text-sm text-[#52616b]">Hello! — Start with everyday greetings.</p>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#dce8df]"><div className="h-full w-1/3 rounded-full bg-[#398078]" /></div>
              <p className="mt-2 text-xs text-[#75817f]">A preview of the learning experience</p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#edf0e9] p-4"><BookOpenText size={22} className="text-[#398078]" /><p className="mt-3 font-bold">Guided lessons</p><p className="mt-1 text-xs text-[#75817f]">Learn at your pace</p></div>
              <div className="rounded-2xl border border-[#edf0e9] p-4"><GlobeHemisphereWest size={22} className="text-[#e87961]" /><p className="mt-3 font-bold">Useful practice</p><p className="mt-1 text-xs text-[#75817f]">Build everyday fluency</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="languages" className="border-y border-[#e9e9df] bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#398078]">Find your next language</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight">Nine languages to explore</h2>
          <p className="mt-3 max-w-2xl text-[#64716e]">English is your starting point. Choose one additional language and build a dedicated learning path.</p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {languages.map((language) => <div key={language} className="rounded-2xl border border-[#e8ece5] bg-[#fafbf8] px-4 py-4 font-semibold transition hover:border-[#9ac8b6] hover:bg-[#f1f8f2]">{language}</div>)}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="text-3xl font-bold tracking-tight">Learn with a clear path</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ['01', 'Choose', 'Pick one language and set a learning goal.'],
            ['02', 'Practice', 'Work through lessons, vocabulary, and interactive quizzes.'],
            ['03', 'Progress', 'Track your learning activity and celebrate milestones.'],
          ].map(([number, title, description]) => <article key={number} className="rounded-3xl border border-[#e6e9e1] bg-white p-6"><p className="text-sm font-bold text-[#e87961]">{number}</p><h3 className="mt-4 text-xl font-bold">{title}</h3><p className="mt-2 leading-7 text-[#64716e]">{description}</p></article>)}
        </div>
      </section>
      <footer className="border-t border-[#e9e9df] px-6 py-8 text-center text-sm text-[#75817f]">© {new Date().getFullYear()} LinguaNest · Learn. Practice. Communicate.</footer>
    </main>
  )
}
