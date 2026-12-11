import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { CustomSelect } from './CustomSelect'
import { FloppyDiskIcon as FloppyDisk, LockKeyIcon as LockKey, UserCircleIcon as UserCircle } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

export type LearnerPreferences = {
  preferred_level: 'beginner' | 'elementary' | 'intermediate' | 'advanced'
  autoplay_pronunciation: boolean
}

type ProfileSettingsProps = {
  session: Session
  displayName: string
  age: number | null
  mobileNumber: string
  preferences: LearnerPreferences
  onProfileUpdated: (name: string) => void
  onPersonalDetailsUpdated: (age: number, mobileNumber: string) => void
  onPreferencesUpdated: (preferences: LearnerPreferences) => void
}

const levels: LearnerPreferences['preferred_level'][] = ['beginner', 'elementary', 'intermediate', 'advanced']

export function ProfileSettings({ session, displayName, age, mobileNumber, preferences, onProfileUpdated, onPersonalDetailsUpdated, onPreferencesUpdated }: ProfileSettingsProps) {
  const { showError, showSuccess } = useToast()
  const [name, setName] = useState(displayName)
  const [profileAge, setProfileAge] = useState(age === null ? '' : String(age))
  const [profileMobile, setProfileMobile] = useState(mobileNumber)
  const [level, setLevel] = useState(preferences.preferred_level)
  const [autoplay, setAutoplay] = useState(preferences.autoplay_pronunciation)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPreferences, setSavingPreferences] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [preferencesMessage, setPreferencesMessage] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')

  useEffect(() => { setName(displayName) }, [displayName])
  useEffect(() => { setProfileAge(age === null ? '' : String(age)); setProfileMobile(mobileNumber) }, [age, mobileNumber])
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
    const parsedAge = Number(profileAge)
    const cleanedMobile = profileMobile.trim().replace(/[\s()-]/g, '')
    if (!Number.isInteger(parsedAge) || parsedAge < 5 || parsedAge > 120) {
      showError('Enter an age between 5 and 120.', 'profile-age', 'Age')
      return
    }
    if (!/^\+[1-9][0-9]{7,14}$/.test(cleanedMobile)) {
      showError('Enter a valid mobile number with country code, such as +919876543210.', 'profile-mobile', 'Mobile number')
      return
    }
    setSavingProfile(true)
    setProfileMessage('')
    try {
      const { error } = await supabase.from('profiles').update({ display_name: cleaned, age: parsedAge, mobile_number: cleanedMobile }).eq('id', session.user.id)
      if (error) showError('We could not save your display name. Please try again.', 'profile-display-name', 'Display name')
      else {
        onProfileUpdated(cleaned)
        onPersonalDetailsUpdated(parsedAge, cleanedMobile)
        setProfileMessage('Your account details have been updated.')
        showSuccess('Your account details have been updated.', 'Profile saved')
      }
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
    setPreferencesMessage('')
    const next = { preferred_level: level, autoplay_pronunciation: autoplay }
    try {
      const { error } = await supabase.from('profiles').update(next).eq('id', session.user.id)
      if (error) showError('We could not save your learning preferences. Please try again.', 'profile-preferences', 'Learning preferences')
      else {
        onPreferencesUpdated(next)
        setPreferencesMessage('Your learning preferences have been saved.')
        showSuccess('Your learning preferences have been saved.', 'Preferences saved')
      }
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
    setPasswordMessage('')
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) showError(error.message.toLowerCase().includes('weak') ? 'Choose a stronger password and try again.' : 'We could not update your password. Please try again.', 'new-password', 'New password')
      else {
        setPassword('')
        setConfirmPassword('')
        setPasswordMessage('Your password has been updated.')
        showSuccess('Your password has been updated.', 'Password updated')
      }
    } catch {
      showError('We could not update your password. Check your connection and try again.', 'new-password', 'New password')
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <section id="profile-settings" className="mt-4 scroll-mt-24 space-y-6">
      <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Your account</p><h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">Profile & preferences</h2><p className="mt-1 text-sm text-[#4C477A]">Manage your account details and learning experience.</p></div>
      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={(event) => void saveProfile(event)} className="border-2 border-[#1E1B4B] bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-[#D4CCF7] pb-4"><span className="grid size-10 place-items-center border-2 border-[#1E1B4B] bg-[#834DFB] text-white"><UserCircle size={22} /></span><div><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Personal information</h3><p className="text-xs text-[#4C477A]">Your account email is read-only.</p></div></div>
          <label className="block text-sm font-bold text-[#1E1B4B]">Email address<input value={session.user.email ?? ''} readOnly className="mt-2 w-full border-2 border-[#D4CCF7] bg-[#F5F3FF] px-4 py-3 font-normal text-[#4C477A]" /></label>
          <label className="mt-4 block text-sm font-bold text-[#1E1B4B]">Full name<input id="profile-display-name" value={name} onChange={(event) => { setName(event.target.value); setProfileMessage('') }} maxLength={80} required className="mt-2 w-full border-2 border-[#1E1B4B] bg-white px-4 py-3 font-normal text-[#1E1B4B] outline-none focus:border-[#834DFB]" /></label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-bold text-[#1E1B4B]">Age<input id="profile-age" type="number" min={5} max={120} step={1} required value={profileAge} onChange={(event) => { setProfileAge(event.target.value); setProfileMessage('') }} className="mt-2 w-full border-2 border-[#1E1B4B] bg-white px-4 py-3 font-normal text-[#1E1B4B] outline-none focus:border-[#834DFB]" /></label>
            <label className="block text-sm font-bold text-[#1E1B4B]">Mobile number<input id="profile-mobile" type="tel" required value={profileMobile} onChange={(event) => { setProfileMobile(event.target.value); setProfileMessage('') }} autoComplete="tel" placeholder="+919876543210" className="mt-2 w-full border-2 border-[#1E1B4B] bg-white px-4 py-3 font-normal text-[#1E1B4B] outline-none focus:border-[#834DFB]" /></label>
          </div>
          {profileMessage && <p role="status" className="mt-4 border border-[#834DFB] bg-[#EDE9FE] px-4 py-2.5 text-xs font-bold text-[#1E1B4B]">{profileMessage}</p>}
          <button disabled={savingProfile || (name.trim() === displayName && String(age ?? '') === profileAge && mobileNumber === profileMobile)} className="ln-primary-action mt-5 inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"><FloppyDisk size={17} /> {savingProfile ? 'Saving…' : 'Save profile'}</button>
        </form>

        <form onSubmit={(event) => void savePreferences(event)} className="border-2 border-[#1E1B4B] bg-white p-5 sm:p-6">
          <div className="mb-5 border-b border-[#D4CCF7] pb-4"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Learning preferences</h3><p className="mt-1 text-xs text-[#4C477A]">These preferences are saved to your account.</p></div>
          <label className="block text-sm font-bold text-[#1E1B4B]">Preferred learning level<div className="mt-2"><CustomSelect id="profile-preferences" ariaLabel="Preferred learning level" value={level} onChange={(value) => { setLevel(value as LearnerPreferences['preferred_level']); setPreferencesMessage('') }} options={levels.map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} /></div></label>
          <label className="mt-5 flex cursor-pointer items-start gap-3 border border-[#D4CCF7] bg-[#F5F3FF] p-4 text-sm"><input type="checkbox" checked={autoplay} onChange={(event) => { setAutoplay(event.target.checked); setPreferencesMessage('') }} className="mt-0.5 size-4 accent-[#834DFB]" /><span><span className="block font-bold text-[#1E1B4B]">Automatic pronunciation</span><span className="mt-1 block text-xs leading-5 text-[#4C477A]">Play supported pronunciation automatically when opening listening exercises and revealing vocabulary.</span></span></label>
          {preferencesMessage && <p role="status" className="mt-4 border border-[#834DFB] bg-[#EDE9FE] px-4 py-2.5 text-xs font-bold text-[#1E1B4B]">{preferencesMessage}</p>}
          <button disabled={savingPreferences || (level === preferences.preferred_level && autoplay === preferences.autoplay_pronunciation)} className="ln-primary-action mt-5 inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"><FloppyDisk size={17} /> {savingPreferences ? 'Saving…' : 'Save preferences'}</button>
        </form>

        <form onSubmit={(event) => void updatePassword(event)} className="border-2 border-[#1E1B4B] bg-white p-5 sm:p-6 xl:col-span-2">
          <div className="mb-5 flex items-center gap-3 border-b border-[#D4CCF7] pb-4"><span className="grid size-10 place-items-center border-2 border-[#1E1B4B] bg-[#1E1B4B] text-[#F0E100]"><LockKey size={21} /></span><div><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Change password</h3><p className="text-xs text-[#4C477A]">Use at least 8 characters. Your current session remains active.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-bold text-[#1E1B4B]">New password<input id="new-password" type="password" minLength={8} autoComplete="new-password" required value={password} onChange={(event) => { setPassword(event.target.value); setPasswordMessage('') }} className="mt-2 w-full border-2 border-[#1E1B4B] bg-white px-4 py-3 font-normal text-[#1E1B4B]" placeholder="At least 8 characters" /></label>
            <label className="block text-sm font-bold text-[#1E1B4B]">Confirm new password<input id="confirm-password" type="password" minLength={8} autoComplete="new-password" required value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setPasswordMessage('') }} className="mt-2 w-full border-2 border-[#1E1B4B] bg-white px-4 py-3 font-normal text-[#1E1B4B]" placeholder="Re-enter new password" /></label>
          </div>
          {passwordMessage && <p role="status" className="mt-4 border border-[#834DFB] bg-[#EDE9FE] px-4 py-2.5 text-xs font-bold text-[#1E1B4B]">{passwordMessage}</p>}
          <button disabled={changingPassword || !password || !confirmPassword} className="mt-5 inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-5 py-3 text-sm font-extrabold uppercase tracking-wider text-[#1E1B4B] transition hover:bg-[#ECE8FF] disabled:opacity-50">{changingPassword ? 'Updating…' : 'Update password'}</button>
        </form>
      </div>
    </section>
  )
}
