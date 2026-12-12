import { useEffect, useMemo, useState } from 'react'
import { ArrowsClockwiseIcon as RefreshCw, ChartBarIcon as ChartBar, UsersThreeIcon as Users, BookOpenTextIcon as BookOpenText } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type UserRow = {
  id: string
  email: string
  display_name: string
  role: 'admin' | 'learner'
  created_at: string
  active_language: string
  completed_lessons: number
  started_lessons: number
  total_attempts: number
  correct_attempts: number
  total_xp: number
}

type CourseRow = {
  code: string
  name: string
  native_name: string
  is_active: boolean
  lesson_count: number
  published_lessons: number
  draft_lessons: number
  exercise_count: number
  vocabulary_count: number
  published_vocabulary: number
  learners_with_progress: number
  learners_with_completions: number
}

type Overview = {
  totals: {
    accounts: number
    learners: number
    admins: number
    lessons: number
    published_lessons: number
    exercises: number
    vocabulary: number
    published_vocabulary: number
    lesson_completions: number
    exercise_attempts: number
    correct_attempts: number
  }
  users: UserRow[]
  courses: CourseRow[]
}

const number = (value: number) => new Intl.NumberFormat().format(value)
const percent = (value: number, total: number) => total ? Math.round((value / total) * 100) : 0

export function AdminWorkspaceOverview() {
  const [data, setData] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(true)
  const [section, setSection] = useState<'overview' | 'users' | 'courses'>('overview')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'learner' | 'admin'>('all')
  const { showError } = useToast()

  async function load() {
    if (!supabase) return
    setLoading(true)
    const { data: result, error } = await supabase.rpc('admin_get_workspace_overview')
    if (error) {
      showError('We could not load the admin overview. Refresh and try again.', 'admin-overview', 'Admin overview')
    } else {
      setData(result as Overview)
    }
    setLoading(false)
  }

  useEffect(() => { void load() }, [])

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return (data?.users ?? []).filter(user =>
      (roleFilter === 'all' || user.role === roleFilter)
      && (!query || user.display_name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query)),
    )
  }, [data, search, roleFilter])

  const totals = data?.totals
  const cards = [
    { label: 'Accounts', value: totals?.accounts ?? 0, detail: `${totals?.learners ?? 0} learners · ${totals?.admins ?? 0} admins`, icon: Users },
    { label: 'Published lessons', value: totals?.published_lessons ?? 0, detail: `${totals?.lessons ?? 0} total lessons`, icon: BookOpenText },
    { label: 'Exercise attempts', value: totals?.exercise_attempts ?? 0, detail: `${percent(totals?.correct_attempts ?? 0, totals?.exercise_attempts ?? 0)}% correct`, icon: ChartBar },
    { label: 'Published vocabulary', value: totals?.published_vocabulary ?? 0, detail: `${totals?.vocabulary ?? 0} total words`, icon: BookOpenText },
  ]

  return (
    <section className="space-y-5" id="admin-overview">
      <div className="flex flex-wrap items-start justify-between gap-3 border-2 border-[#1E1B4B] bg-white p-5 sm:p-7">
        <div><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Administration</p><h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">Workspace overview</h2><p className="mt-1 text-sm text-[#4C477A]">Account directory, learner progress and course performance from the live database.</p></div>
        <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF] disabled:opacity-50"><RefreshCw size={15}/> Refresh</button>
      </div>
      <div className="flex flex-wrap gap-2 border-2 border-[#1E1B4B] bg-white p-2">
        {([['overview','Overview'],['users','Users & progress'],['courses','Courses & statistics']] as const).map(([value,label]) => <button key={value} onClick={() => setSection(value)} className={`px-4 py-2 text-xs font-extrabold uppercase tracking-wider ${section === value ? 'bg-[#834DFB] text-white' : 'text-[#1E1B4B] hover:bg-[#F5F3FF]'}`}>{label}</button>)}
      </div>
      {loading && !data ? <p className="border border-[#D4CCF7] bg-white p-8 text-center text-sm text-[#4C477A]">Loading administration data…</p> : !data ? <p className="border-2 border-[#DC2626] bg-white p-5 text-sm text-[#991B1B]">Admin data is unavailable. Check your connection and refresh.</p> : <>
        {section === 'overview' && <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(card => <article key={card.label} className="border-2 border-[#1E1B4B] bg-white p-5"><div className="flex items-center justify-between"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">{card.label}</p><card.icon size={20} className="text-[#834DFB]"/></div><p className="mt-3 font-mono text-3xl font-bold text-[#1E1B4B]">{number(card.value)}</p><p className="mt-1 text-xs text-[#4C477A]">{card.detail}</p></article>)}</div>
          <div className="grid gap-4 lg:grid-cols-2">
            <article className="border-2 border-[#1E1B4B] bg-white p-5"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Learning activity</h3><div className="mt-4 grid grid-cols-2 gap-3"><div className="bg-[#F5F3FF] p-4"><p className="text-xs text-[#4C477A]">Lesson completions</p><p className="mt-1 font-mono text-2xl font-bold">{number(totals?.lesson_completions ?? 0)}</p></div><div className="bg-[#F5F3FF] p-4"><p className="text-xs text-[#4C477A]">Correct exercise attempts</p><p className="mt-1 font-mono text-2xl font-bold">{number(totals?.correct_attempts ?? 0)}</p></div></div></article>
            <article className="border-2 border-[#1E1B4B] bg-white p-5"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Content availability</h3><div className="mt-4 space-y-4">{[{label:'Lessons',published:totals?.published_lessons ?? 0,total:totals?.lessons ?? 0},{label:'Vocabulary',published:totals?.published_vocabulary ?? 0,total:totals?.vocabulary ?? 0}].map(item => <div key={item.label}><div className="mb-1 flex justify-between text-sm"><span>{item.label}</span><strong>{number(item.published)} / {number(item.total)} published</strong></div><div className="h-2 bg-[#EDE9FE]"><div className="h-2 bg-[#834DFB]" style={{width:`${percent(item.published,item.total)}%`}}/></div></div>)}</div></article>
          </div>
          <article className="border-2 border-[#1E1B4B] bg-white p-5"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Latest accounts</h3><div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-[#D4CCF7] text-xs uppercase"><tr><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Role</th><th className="py-2 pr-3">Email</th><th className="py-2">Joined</th></tr></thead><tbody>{data.users.slice(0,5).map(user => <tr key={user.id} className="border-b border-[#F0ECFF]"><td className="py-3 pr-3 font-semibold">{user.display_name}</td><td className="py-3 pr-3 capitalize">{user.role}</td><td className="py-3 pr-3">{user.email || '—'}</td><td className="py-3">{new Date(user.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div></article>
        </>}
        {section === 'users' && <article className="border-2 border-[#1E1B4B] bg-white p-5 sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="font-display text-xl font-semibold">Users & learner progress</h3><p className="text-sm text-[#4C477A]">Account identity and aggregate learning metrics. Passwords and authentication secrets are never exposed.</p></div><span className="font-mono text-sm font-bold">{visibleUsers.length} accounts</span></div><div className="my-4 grid gap-3 sm:grid-cols-2"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name or email" className="border-2 border-[#1E1B4B] p-3 text-sm"/><select value={roleFilter} onChange={event => setRoleFilter(event.target.value as typeof roleFilter)} className="border-2 border-[#1E1B4B] p-3 text-sm"><option value="all">All roles</option><option value="learner">Learners</option><option value="admin">Administrators</option></select></div><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b-2 border-[#1E1B4B] bg-[#F5F3FF] text-xs uppercase"><tr><th className="p-3">Account</th><th className="p-3">Role</th><th className="p-3">Language</th><th className="p-3">Lessons completed</th><th className="p-3">Started</th><th className="p-3">Attempts</th><th className="p-3">Accuracy</th><th className="p-3">XP</th></tr></thead><tbody>{visibleUsers.map(user => <tr key={user.id} className="border-b border-[#EDE9FE]"><td className="p-3"><p className="font-semibold">{user.display_name}</p><p className="text-xs text-[#4C477A]">{user.email}</p></td><td className="p-3 capitalize">{user.role}</td><td className="p-3 uppercase">{user.active_language}</td><td className="p-3 font-mono">{number(user.completed_lessons)}</td><td className="p-3 font-mono">{number(user.started_lessons)}</td><td className="p-3 font-mono">{number(user.total_attempts)}</td><td className="p-3 font-mono">{percent(user.correct_attempts,user.total_attempts)}%</td><td className="p-3 font-mono">{number(user.total_xp)}</td></tr>)}</tbody></table>{visibleUsers.length===0 && <p className="py-8 text-center text-sm text-[#4C477A]">No accounts match this search.</p>}</div></article>}
        {section === 'courses' && <article className="border-2 border-[#1E1B4B] bg-white p-5 sm:p-7"><div><h3 className="font-display text-xl font-semibold">Course performance</h3><p className="text-sm text-[#4C477A]">Language-level content coverage and learner engagement.</p></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b-2 border-[#1E1B4B] bg-[#F5F3FF] text-xs uppercase"><tr><th className="p-3">Language</th><th className="p-3">Status</th><th className="p-3">Lessons</th><th className="p-3">Exercises</th><th className="p-3">Vocabulary</th><th className="p-3">Learners with progress</th><th className="p-3">Learners completing lessons</th></tr></thead><tbody>{data.courses.map(course => <tr key={course.code} className="border-b border-[#EDE9FE]"><td className="p-3"><p className="font-semibold">{course.name}</p><p className="text-xs text-[#4C477A]">{course.native_name}</p></td><td className="p-3">{course.is_active ? 'Active' : 'Inactive'}</td><td className="p-3 font-mono">{number(course.published_lessons)} published / {number(course.draft_lessons)} draft</td><td className="p-3 font-mono">{number(course.exercise_count)}</td><td className="p-3 font-mono">{number(course.published_vocabulary)} published / {number(course.vocabulary_count)} total</td><td className="p-3 font-mono">{number(course.learners_with_progress)}</td><td className="p-3 font-mono">{number(course.learners_with_completions)}</td></tr>)}</tbody></table></div></article>}
      </>}
    </section>
  )
}
