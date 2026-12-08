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
    let finishTimer: number | undefined
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      finishTimer = window.setTimeout(() => onCompleteRef.current(), variant === 'intro' ? 180 : 80)
      return () => window.clearTimeout(finishTimer)
    }

    const interval = window.setInterval(() => {
      setIndex((current) => {
        if (current < sequence.length - 1) return current + 1

        window.clearInterval(interval)
        setLeaving(true)
        finishTimer = window.setTimeout(() => onCompleteRef.current(), 280)
        return current
      })
    }, variant === 'intro' ? 360 : 220)

    return () => {
      window.clearInterval(interval)
      if (finishTimer !== undefined) window.clearTimeout(finishTimer)
    }
  }, [sequence.length, variant])

  const language = sequence[index]

  return (
    <div
      className={`ln-language-transition ${leaving ? 'is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={variant === 'intro' ? 'Introducing the ten languages available in LinguaNest' : 'Transitioning between LinguaNest pages'}
    >
      <div className="ln-transition-atmosphere" aria-hidden="true">
        <svg className="ln-transition-map" viewBox="0 0 1100 560" fill="none">
          <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M92 145 132 112 188 102 223 124 270 119 301 151 283 184 250 194 231 230 194 238 178 272 145 260 129 226 99 211 75 177Z" />
            <path d="m263 282 35 19 19 48-11 48-25 55-26 54-22-17-8-56-17-53 13-47Z" />
            <path d="m455 132 42-27 49 8 22 28 42-6 33 22 43-2 27 30-22 27-46 1-23 31-44-6-20 28-45-8-22-36-37-11-15-35Z" />
            <path d="m545 245 47-10 41 20 26 41-13 57-33 56-28 42-32-28-14-57-25-51 6-42Z" />
            <path d="m675 129 47-25 62 10 31 29 61-2 45 31 48 7 31 35-22 32-58-6-35 26-45-17-31 14-43-18-32 9-27-34-43-11-19-38Z" />
            <path d="m883 315 43-19 52 13 34 36-17 39-54 13-46-20-29-34Z" />
            <path d="m365 91 12-18 21 5 9 19-18 13Z" />
            <path d="m760 256 20 9 7 23-18 13-17-18Z" />
          </g>
          <g fill="currentColor">
            <circle cx="180" cy="170" r="5" /><circle cx="292" cy="340" r="4" />
            <circle cx="515" cy="178" r="5" /><circle cx="601" cy="300" r="4" />
            <circle cx="790" cy="174" r="5" /><circle cx="930" cy="350" r="4" />
          </g>
          <g stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 10" opacity=".7">
            <path d="M180 170 Q350 10 515 178 T790 174" />
            <path d="M292 340 Q450 460 601 300 T930 350" />
          </g>
        </svg>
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
