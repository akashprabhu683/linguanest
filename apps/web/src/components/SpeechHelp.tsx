import { useId, useState } from 'react'

type SpeechPlatform = 'windows' | 'macos' | 'android' | 'ios' | 'linux' | 'other'

const platforms: { id: SpeechPlatform; label: string }[] = [
  { id: 'windows', label: 'Windows' },
  { id: 'macos', label: 'macOS' },
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iPhone / iPad' },
  { id: 'linux', label: 'Linux' },
  { id: 'other', label: 'Other' },
]

const setupSteps: Record<SpeechPlatform, string[]> = {
  windows: [
    'Open Settings → Time & language → Language & region.',
    'Select the language you want, open its Language options, and look for Speech → Download. Availability varies by language and Windows edition.',
    'You can also check Settings → Time & language → Speech → Manage voices → Add voices, if that option is available.',
  ],
  macos: [
    'Open Apple menu → System Settings → Accessibility → Read & Speak.',
    'Open the System voice menu and choose Manage Voices (or the information button beside the voice).',
    'Select the language/voice and download it when a download option is shown.',
  ],
  android: [
    'Open Settings → Accessibility → Text-to-speech output. The exact menu name can vary by device.',
    'Open settings for your Preferred engine (for example, Speech Services by Google).',
    'Choose Install voice data, then download the language you need. Confirm that language is selected in Text-to-speech output.',
  ],
  ios: [
    'Open Settings → Accessibility → Spoken Content → Voices.',
    'Choose the language and dialect you need, then select an available voice.',
    'Download the voice if a download option is shown. Some voice and language choices vary by iOS/iPadOS version.',
  ],
  linux: [
    'Voice availability depends on your Linux distribution, installed speech engine, and browser.',
    'Use your distribution’s software/settings tools to install and configure a text-to-speech engine and a voice for the language.',
    'Restart the browser after installing the voice. LinguaNest can only use voices that the browser exposes.',
  ],
  other: [
    'Open your device’s Accessibility or Text-to-speech settings.',
    'Look for Text-to-speech, Spoken Content, Speech, or Voice settings and install the language voice if it is offered.',
    'If no compatible voice is offered, this browser/device may not provide speech for that language.',
  ],
}

function detectPlatform(): SpeechPlatform {
  if (typeof navigator === 'undefined') return 'other'
  const agent = navigator.userAgent.toLowerCase()
  if (/android/.test(agent)) return 'android'
  if (/iphone|ipad|ipod/.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  if (/windows/.test(agent)) return 'windows'
  if (/macintosh|mac os x/.test(agent)) return 'macos'
  if (/linux/.test(agent)) return 'linux'
  return 'other'
}

const languageNames: Record<string, string> = {
  en: 'English', fr: 'French', de: 'German', es: 'Spanish', ja: 'Japanese',
  ko: 'Korean', ta: 'Tamil', hi: 'Hindi', zh: 'Chinese', ar: 'Arabic',
}

export function SpeechHelp({
  languageCode,
  message,
  onRetry,
}: {
  languageCode: string
  message: string
  onRetry: () => void
}) {
  const [platform, setPlatform] = useState<SpeechPlatform>(detectPlatform)
  const titleId = useId()
  const language = languageNames[languageCode] ?? languageCode.toUpperCase()

  return (
    <section className="mt-4 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4 sm:p-5" aria-labelledby={titleId}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Pronunciation setup</p>
          <h3 id={titleId} className="mt-1 text-base font-extrabold text-[#1E1B4B]">{language} voice not available</h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#4C477A]">{message} Voice availability depends on your device, installed speech voices, and browser support. LinguaNest will not substitute an unrelated voice.</p>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-bold text-[#1E1B4B]">Choose your device</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {platforms.map(item => (
            <button
              key={item.id}
              type="button"
              aria-pressed={platform === item.id}
              onClick={() => setPlatform(item.id)}
              className={`border-2 px-3 py-2 text-xs font-bold transition-colors ${platform === item.id ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-[#D4CCF7] bg-white text-[#4C477A] hover:border-[#834DFB]'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#1E1B4B]">
        {setupSteps[platform].map(step => <li key={step}>{step}</li>)}
      </ol>

      <p className="mt-4 border-l-4 border-[#834DFB] bg-white px-3 py-2 text-sm leading-6 text-[#4C477A]">
        After installing a voice, close and reopen your browser (or reload LinguaNest), then try again. Some languages may not have a compatible voice for every device or browser. If the voice still does not appear, this browser is not exposing it to the website.
      </p>

      <button type="button" onClick={onRetry} className="ln-primary-action mt-4 px-5 py-3 text-sm font-extrabold">
        Check voice again
      </button>
    </section>
  )
}
