import { useEffect, useRef, useState } from 'react'

type LanguageTransitionProps = {
  variant: 'intro' | 'short'
  onComplete: () => void
}

const languages = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'fr', name: 'French', native: 'Français' },
  { code: 'de', name: 'German', native: 'Deutsch' },
  { code: 'es', name: 'Spanish', native: 'Español' },
  { code: 'ja', name: 'Japanese', native: '日本語' },
  { code: 'ko', name: 'Korean', native: '한국어' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'zh', name: 'Chinese', native: '中文' },
  { code: 'ar', name: 'Arabic', native: 'العربية' },
]

const shortSequence = [languages[0], languages[4], languages[6]]

export function LanguageTransition({ variant, onComplete }: LanguageTransitionProps) {
  const sequence = variant === 'intro' ? languages : shortSequence
  const [index, setIndex] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let finishTimer: number | undefined

    if (reducedMotion) {
      finishTimer = window.setTimeout(() => onCompleteRef.current(), variant === 'intro' ? 180 : 80)
      return () => window.clearTimeout(finishTimer)
    }

    const displayDuration = variant === 'intro' ? 360 : 220
    const stepTimer = window.setTimeout(() => {
      if (index < sequence.length - 1) {
        setIndex((current) => current + 1)
        return
      }

      setLeaving(true)
      finishTimer = window.setTimeout(() => onCompleteRef.current(), 280)
    }, displayDuration)

    return () => {
      window.clearTimeout(stepTimer)
      if (finishTimer !== undefined) window.clearTimeout(finishTimer)
    }
  }, [index, sequence.length, variant])

  const language = sequence[index]

  return (
    <div
      className={`ln-language-transition ${leaving ? 'is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={variant === 'intro' ? 'Introducing the ten languages available in LinguaNest' : 'Transitioning between LinguaNest pages'}
    >
      <div className="ln-transition-atmosphere" aria-hidden="true">
        <img
          className="ln-transition-map"
          src="https://upload.wikimedia.org/wikipedia/commons/3/3d/Simplified_World_Map_%28Vector%29.svg"
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="low"
        />
        <span className="ln-transition-word ln-transition-word-one">BONJOUR</span>
        <span className="ln-transition-word ln-transition-word-two">こんにちは</span>
        <span className="ln-transition-word ln-transition-word-three">வணக்கம்</span>
        <span className="ln-transition-word ln-transition-word-four">HOLA</span>
        <span className="ln-transition-word ln-transition-word-five">مرحبا</span>
      </div>

      <div className="ln-transition-content">
        <div className="ln-transition-brand">
          <span className="ln-transition-brand-mark" aria-hidden="true">L</span>
          <span>LINGUANEST</span>
        </div>

        <p className="ln-transition-eyebrow">{variant === 'intro' ? 'A world of languages' : 'Your next chapter starts here'}</p>

        <div className="ln-transition-language" key={language.code}>
          <span className="ln-transition-native" lang={language.code}>{language.native}</span>
          <span className="ln-transition-name">{language.name}</span>
        </div>

        <div className="ln-transition-progress" aria-hidden="true">
          <span style={{ width: `${((index + 1) / sequence.length) * 100}%` }} />
        </div>

        <div className="ln-transition-meta">
          <span>{variant === 'intro' ? 'LEARN · PRACTISE · COMMUNICATE' : 'MOVING THROUGH LINGUANEST'}</span>
          <span>{String(index + 1).padStart(2, '0')} / {String(sequence.length).padStart(2, '0')}</span>
        </div>
      </div>
    </div>
  )
}
