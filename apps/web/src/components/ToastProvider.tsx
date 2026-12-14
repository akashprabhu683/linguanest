import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type ToastNotice = {
  id: number
  message: string
  targetId?: string
  targetLabel?: string
  title: string
  variant: 'error' | 'success' | 'feedback' | 'reward' | 'achievement'
}

type ToastContextValue = {
  showError: (message: string, targetId?: string, targetLabel?: string) => void
  showSuccess: (message: string, title?: string) => void
  showFeedback: (message: string, isCorrect: boolean) => void
  showReward: (message: string, title?: string) => void
  showAchievement: (message: string, title?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)
const SOUND_EFFECTS_KEY = 'linguanest:sound-effects-v1'
const SOUND_SETTING_EVENT = 'linguanest:sound-setting'

function readSoundEnabled() {
  try {
    return window.localStorage.getItem(SOUND_EFFECTS_KEY) !== 'false'
  } catch {
    return true
  }
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<ToastNotice | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const soundEnabledRef = useRef(readSoundEnabled())

  // Start audio directly from a real pointer/keyboard gesture, then play
  // after resume() resolves. This avoids dropping the first interaction sound.
  useEffect(() => {
    const playForTarget = (target: EventTarget | null) => {
      if (!soundEnabledRef.current || !(target instanceof Element)) return
      const control = target.closest('button, a, [role="button"]')
      if (!control || control.getAttribute('aria-disabled') === 'true' || (control instanceof HTMLButtonElement && control.disabled)) return
      try {
        const audio = audioContextRef.current ?? new AudioContext()
        audioContextRef.current = audio
        const play = () => {
          if (!soundEnabledRef.current || audio.state !== 'running') return
          const now = audio.currentTime
          const oscillator = audio.createOscillator()
          const gain = audio.createGain()
          oscillator.type = 'sine'
          oscillator.frequency.setValueAtTime(560, now)
          gain.gain.setValueAtTime(0.0001, now)
          gain.gain.exponentialRampToValueAtTime(0.16, now + 0.012)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)
          oscillator.connect(gain)
          gain.connect(audio.destination)
          oscillator.start(now)
          oscillator.stop(now + 0.08)
        }
        if (audio.state === 'suspended') void audio.resume().then(play).catch(() => undefined)
        else play()
      } catch {
        // UI remains fully usable if Web Audio is unavailable or blocked.
      }
    }
    const onPointerDown = (event: PointerEvent) => playForTarget(event.target)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') playForTarget(event.target)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [])

  useEffect(() => {
    const syncSoundSetting = (event: Event) => {
      const custom = event as CustomEvent<boolean>
      soundEnabledRef.current = typeof custom.detail === 'boolean' ? custom.detail : readSoundEnabled()
    }
    window.addEventListener(SOUND_SETTING_EVENT, syncSoundSetting)
    return () => {
      window.removeEventListener(SOUND_SETTING_EVENT, syncSoundSetting)
    }
  }, [])

  const showError = useCallback((message: string, targetId?: string, targetLabel?: string) => {
    setNotice({ id: Date.now(), message, targetId, targetLabel, title: 'Something needs your attention', variant: 'error' })
  }, [])

  const showSuccess = useCallback((message: string, title = 'Saved successfully') => {
    setNotice({ id: Date.now(), message, title, variant: 'success' })
  }, [])

  const showFeedback = useCallback((message: string, isCorrect: boolean) => {
    setNotice({ id: Date.now(), message, title: isCorrect ? 'Correct answer' : 'Keep practising', variant: isCorrect ? 'success' : 'feedback' })
  }, [])

  const playRewardSound = useCallback(() => {
    try {
      if (!soundEnabledRef.current) return

      // Reward events can arrive after asynchronous work or during a
      // background refresh. Do not silently skip them when no context exists.
      const audio = audioContextRef.current ?? new AudioContext()
      audioContextRef.current = audio

      const play = () => {
        if (!soundEnabledRef.current || audio.state !== 'running') return
        const now = audio.currentTime
        ;[660, 880].forEach((frequency, index) => {
          const start = now + index * 0.16
          const oscillator = audio.createOscillator()
          const gain = audio.createGain()
          oscillator.type = 'sine'
          oscillator.frequency.setValueAtTime(frequency, start)
          gain.gain.setValueAtTime(0.0001, start)
          gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02)
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22)
          oscillator.connect(gain)
          gain.connect(audio.destination)
          oscillator.start(start)
          oscillator.stop(start + 0.23)
        })
      }

      if (audio.state === 'suspended') {
        void audio.resume().then(play).catch(() => undefined)
      } else {
        play()
      }
    } catch {
      // Reward feedback must still work when audio is unavailable.
    }
  }, [])

  const showReward = useCallback((message: string, title = 'XP earned') => {
    setNotice({ id: Date.now(), message, title, variant: 'reward' })
    playRewardSound()
  }, [playRewardSound])

  const showAchievement = useCallback((message: string, title = 'Achievement unlocked') => {
    setNotice({ id: Date.now(), message, title, variant: 'achievement' })
    playRewardSound()
  }, [playRewardSound])

  useEffect(() => {
    if (!notice || notice.variant === 'error') return
    const timeout = window.setTimeout(() => setNotice(current => current?.id === notice.id ? null : current), 5200)
    return () => window.clearTimeout(timeout)
  }, [notice])

  function goToTarget() {
    if (!notice?.targetId) return
    const target = document.getElementById(notice.targetId)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      if (target instanceof HTMLElement) {
        target.focus({ preventScroll: true })
        target.classList.add('ring-2', 'ring-red-400')
        window.setTimeout(() => target.classList.remove('ring-2', 'ring-red-400'), 1800)
      }
    }
    setNotice(null)
  }

  return (
    <ToastContext.Provider value={{ showError, showSuccess, showFeedback, showReward, showAchievement }}>
      {children}
      {notice && (
        <div key={notice.id} style={{ position: 'fixed', top: 'max(1rem, env(safe-area-inset-top))', left: '50%', transform: 'translateX(-50%)', zIndex: 99999, width: 'min(92vw, 460px)' }} role={notice.variant === 'error' ? 'alert' : 'status'} aria-live={notice.variant === 'error' ? 'assertive' : 'polite'}>
          <div className={`border-2 bg-white p-4 shadow-[6px_6px_0_0_#1E1B4B] ${notice.variant === 'error' ? 'border-[#DC2626]' : notice.variant === 'feedback' ? 'border-[#834DFB]' : 'border-[#1E1B4B]'}`}>
            <div className="flex items-start gap-3">
              <span className={`grid size-8 shrink-0 place-items-center border text-sm font-extrabold ${notice.variant === 'error' ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]' : notice.variant === 'success' ? 'border-[#15803D] bg-[#F0FDF4] text-[#166534]' : notice.variant === 'feedback' ? 'border-[#834DFB] bg-[#F5F3FF] text-[#4C1D95]' : 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]'}`} aria-hidden="true">{notice.variant === 'error' ? '!' : notice.variant === 'success' ? '✓' : notice.variant === 'feedback' ? 'i' : notice.variant === 'achievement' ? '★' : '+'}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[#1E1B4B]">{notice.title}</p>
                <p className="mt-1 text-sm leading-5 text-[#4C477A]">{notice.message}</p>
                {notice.targetId && <button onClick={goToTarget} className="mt-3 text-sm font-bold text-[#834DFB] underline underline-offset-4 hover:text-[#6D28D9]">Go to {notice.targetLabel ?? 'the problem'}</button>}
              </div>
              <button onClick={() => setNotice(null)} aria-label={`Dismiss ${notice.variant === 'error' ? 'error' : 'notification'}`} className="px-2 py-1 text-lg leading-none text-[#4C477A] hover:bg-[#F5F3FF]">×</button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
