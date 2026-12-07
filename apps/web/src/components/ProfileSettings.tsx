import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { FloppyDisk, LockKey, UserCircle } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

export type LearnerPreferences = {
  preferred_level: 'beginner' | 'elementary' | 'intermediate' | 'advanced'
  autoplay_pronunciation: boolean
}

type ProfileSettingsProps = {
  session: Session
  displayName: string
  preferences: LearnerPreferences
  onProfileUpdated: (name: string) => void
  onPreferencesUpdated: (preferences: LearnerPreferences) => void
}

const levels: LearnerPreferences['preferred_level'][] = ['beginner', 'elementary', 'intermediate', 'advanced']

export function ProfileSettings({ session, displayName, preferences, onProfileUpdated, onPreferencesUpdated }: ProfileSettingsProps) {
  const { showError } = useToast()
  const [name, setName] = useState(displayName)
  const [level, setLevel] = useState(preferences.preferred_level)
  const [autoplay, setAutoplay] = useState(preferences.autoplay_pronunciation)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPreferences, setSavingPreferences] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => { setName(displayName) }, [displayName])
  useEffect(() => {
    setLevel(preferences.preferred_level)
    setAutoplay(preferences.autoplay_pronunciation)
  }, [preferences])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    const cleaned = name.trim()
    if (!cleaned || cleaned.length > 80) {
      showError('Enter a display name between 1 and 80 characters.', 'profile-display-name', 'Display name')
      return
    }
    setSavingProfile(true)
    try {
      const { error } = await supabase.from('profiles').update({ display_name: cleaned }).eq('id', session.user.id)
      if (error) showError('We could not save your display name. Please try again.', 'profile-display-name', 'Display name')
      else onProfileUpdated(cleaned)
    } catch {
      showError('We could not save your display name. Check your connection and try again.', 'profile-display-name', 'Display name')
    } finally {
      setSavingProfile(false)
    }
  }

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setSavingPreferences(true)
    const next = { preferred_level: level, autoplay_pronunciation: autoplay }
    try {
      const { error } = await supabase.from('profiles').update(next).eq('id', session.user.id)
      if (error) showError('We could not save your learning preferences. Please try again.', 'profile-preferences', 'Learning preferences')
      else onPreferencesUpdated(next)
    } catch {
      showError('We could not save your learning preferences. Check your connection and try again.', 'profile-preferences', 'Learning preferences')
    } finally {
      setSavingPreferences(false)
    }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    if (password.length < 8) {
      showError('Choose a password with at least 8 characters.', 'new-password', 'New password')
      return
    }
    if (password !== confirmPassword) {
      showError('The passwords do not match. Check the confirmation field.', 'confirm-password', 'Confirm password')
      return
    }
    setChangingPassword(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) showError(error.message.toLowerCase().includes('weak') ? 'Choose a stronger password and try again.' : 'We could not update your password. Please try again.', 'new-password', 'New password')
      else {
        setPassword('')
        setConfirmPassword('')
      }
    } catch {
      showError('We could not update your password. Check your connection and try again.', 'new-password', 'New password')
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <section id="profile-settings" className="mt-10 scroll-mt-24 space-y-5">
      <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B73]">Your account</p><h2 className="mt-1 text-2xl font-bold">Profile & preferences</h2><p className="mt-1 text-sm text-[#71817b]">Manage your account details and learning experience.</p></div>
      <div className="grid gap-5 xl:grid-cols-2">
        <form onSubmit={(event) => void saveProfile(event)} className="rounded-2xl border border-[#e5ebe4] bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#eaf5ed] text-[#176B73]"><UserCircle size={22} /></span><div><h3 className="font-bold">Personal information</h3><p className="text-xs text-[#71817b]">Your account email is read-only.</p></div></div>
          <label className="block text-sm font-semibold">Email address<input value={session.user.email ?? ''} readOnly className="mt-2 w-full rounded-xl border border-[#e2e9e2] bg-[#f7f8f5] px-4 py-3 font-normal text-[#71817b]" /></label>
          <label className="mt-4 block text-sm font-semibold">Display name<input id="profile-display-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required className="mt-2 w-full rounded-xl border border-[#dce3dc] px-4 py-3 font-normal outline-none focus:border-[#176B73]" /></label>
          <button disabled={savingProfile || name.trim() === displayName} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#176B73] px-5 py-3 text-sm font-bold text-white disabled:opacity-50 ln-primary-action"><FloppyDisk size={17} /> {savingProfile ? 'Saving…' : 'Save profile'}</button>
        </form>

        <form onSubmit={(event) => void savePreferences(event)} className="rounded-2xl border border-[#e5ebe4] bg-white p-5 sm:p-6">
          <div className="mb-5"><h3 className="font-bold">Learning preferences</h3><p className="mt-1 text-xs text-[#71817b]">These preferences are saved to your account.</p></div>
          <label className="block text-sm font-semibold">Preferred learning level<select id="profile-preferences" value={level} onChange={(event) => setLevel(event.target.value as LearnerPreferences['preferred_level'])} className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-white px-4 py-3 font-normal">{levels.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select></label>
          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl bg-[#f7f8f5] p-4 text-sm"><input type="checkbox" checked={autoplay} onChange={(event) => setAutoplay(event.target.checked)} className="mt-0.5 size-4 accent-[#176B73]" /><span><span className="block font-semibold">Automatic pronunciation</span><span className="mt-1 block text-xs leading-5 text-[#71817b]">Play supported pronunciation automatically when opening listening exercises and revealing vocabulary.</span></span></label>
          <button disabled={savingPreferences || (level === preferences.preferred_level && autoplay === preferences.autoplay_pronunciation)} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#176B73] px-5 py-3 text-sm font-bold text-white disabled:opacity-50 ln-primary-action"><FloppyDisk size={17} /> {savingPreferences ? 'Saving…' : 'Save preferences'}</button>
        </form>

        <form onSubmit={(event) => void updatePassword(event)} className="rounded-2xl border border-[#e5ebe4] bg-white p-5 sm:p-6 xl:col-span-2">
          <div className="mb-5 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#eaf5ed] text-[#176B73]"><LockKey size={21} /></span><div><h3 className="font-bold">Change password</h3><p className="text-xs text-[#71817b]">Use at least 8 characters. Your current session remains active.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">New password<input id="new-password" type="password" minLength={8} autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-[#dce3dc] px-4 py-3 font-normal" placeholder="At least 8 characters" /></label>
            <label className="block text-sm font-semibold">Confirm new password<input id="confirm-password" type="password" minLength={8} autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-[#dce3dc] px-4 py-3 font-normal" placeholder="Re-enter new password" /></label>
          </div>
          <button disabled={changingPassword || !password || !confirmPassword} className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#d7dfd9] px-5 py-3 text-sm font-bold text-[#176B73] disabled:opacity-50">{changingPassword ? 'Updating…' : 'Update password'}</button>
        </form>
      </div>
    </section>
  )
}
