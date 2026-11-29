const speechLocales: Record<string, string> = {
  en: 'en-US',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ta: 'ta-IN',
  hi: 'hi-IN',
  zh: 'zh-CN',
  ar: 'ar-SA',
}

export type SpeechResult =
  | { ok: true }
  | { ok: false; reason: 'unsupported' | 'missing-voice' | 'failed'; message: string }

function waitForVoices(synthesis: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const current = synthesis.getVoices()
  if (current.length) return Promise.resolve(current)

  return new Promise((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      synthesis.removeEventListener('voiceschanged', onChanged)
      resolve(synthesis.getVoices())
    }
    const onChanged = () => finish()
    synthesis.addEventListener('voiceschanged', onChanged)
    window.setTimeout(finish, 1500)
  })
}

/**
 * Speaks text only with a voice that advertises the requested language.
 * It deliberately avoids silently reading foreign text with an unrelated
 * browser-default voice.
 */
export async function speakText(text: string, languageCode: string): Promise<SpeechResult> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)
    || typeof SpeechSynthesisUtterance === 'undefined') {
    return { ok: false, reason: 'unsupported', message: 'Speech playback is not supported in this browser.' }
  }

  const locale = speechLocales[languageCode]
  if (!locale) {
    return { ok: false, reason: 'missing-voice', message: 'Speech playback is not configured for this language.' }
  }

  const synthesis = window.speechSynthesis
  const voices = await waitForVoices(synthesis)
  const languagePrefix = locale.split('-')[0].toLowerCase()
  const voice = voices.find((candidate) => candidate.lang.toLowerCase() === locale.toLowerCase())
    ?? voices.find((candidate) => candidate.lang.toLowerCase().split('-')[0] === languagePrefix)

  if (!voice) {
    return {
      ok: false,
      reason: 'missing-voice',
      message: `No ${languageCode.toUpperCase()} voice is installed in this browser or operating system. Install a ${languageCode.toUpperCase()} text-to-speech voice and try again.`,
    }
  }

  return new Promise((resolve) => {
    let settled = false
    const finish = (result: SpeechResult) => {
      if (settled) return
      settled = true
      resolve(result)
    }

    // Replacing an in-progress utterance can emit an "interrupted" or
    // "canceled" error for the previous one. Those are expected controls,
    // not playback failures, and should never produce an error toast.
    synthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = voice.lang || locale
    utterance.voice = voice
    utterance.rate = 0.9
    utterance.onend = () => finish({ ok: true })
    utterance.onerror = (event) => {
      if (event.error === 'interrupted' || event.error === 'canceled') {
        finish({ ok: true })
        return
      }
      finish({
        ok: false,
        reason: 'failed',
        message: event.error === 'not-allowed'
          ? 'Your browser blocked speech playback. Interact with the page and try again.'
          : 'Speech playback failed. Check your browser audio settings and try again.',
      })
    }
    try {
      synthesis.speak(utterance)
    } catch {
      finish({ ok: false, reason: 'failed', message: 'Speech playback could not be started.' })
    }
  })
}
