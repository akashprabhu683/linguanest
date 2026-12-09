export type KeyboardLayout = {
  code: string
  label: string
  dir?: 'ltr' | 'rtl'
  rows: string[][]
}

export const KEYBOARD_LAYOUTS: Record<string, KeyboardLayout> = {
  en: {
    code: 'en',
    label: 'English',
    rows: [
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', "'"],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '?'],
    ],
  },
  fr: {
    code: 'fr',
    label: 'Français',
    rows: [
      ['é', 'è', 'ê', 'ë', 'à', 'â', 'ù', 'û', 'ü', 'ç'],
      ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm'],
      ['w', 'x', 'c', 'v', 'b', 'n', 'î', 'ï', 'ô', 'œ', '’'],
    ],
  },
  de: {
    code: 'de',
    label: 'Deutsch',
    rows: [
      ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'],
      ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
      ['y', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '?'],
    ],
  },
  es: {
    code: 'es',
    label: 'Español',
    rows: [
      ['á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ', '¿', '¡'],
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '?'],
    ],
  },
  ja: {
    code: 'ja',
    label: '日本語',
    rows: [
      ['あ', 'い', 'う', 'え', 'お', 'か', 'き', 'く', 'け', 'こ'],
      ['さ', 'し', 'す', 'せ', 'そ', 'た', 'ち', 'つ', 'て', 'と'],
      ['な', 'に', 'ぬ', 'ね', 'の', 'は', 'ひ', 'ふ', 'へ', 'ほ'],
      ['ま', 'み', 'む', 'め', 'も', 'や', 'ゆ', 'よ', 'ら', 'わ', 'ん'],
      ['ア', 'イ', 'ウ', 'エ', 'オ', '山', 'ー', '、', '。'],
    ],
  },
  ko: {
    code: 'ko',
    label: '한국어',
    rows: [
      ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ'],
      ['ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ'],
      ['ㅜ', 'ㅠ', 'ㅡ', 'ㅣ', '가', '물', '한', '글'],
    ],
  },
  ta: {
    code: 'ta',
    label: 'தமிழ்',
    rows: [
      ['அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ'],
      ['க', 'ங', 'ச', 'ஞ', 'ட', 'ண', 'த', 'ந', 'ப', 'ம', 'ய', 'ர'],
      ['ல', 'வ', 'ழ', 'ள', 'ற', 'ன', 'ா', 'ி', 'ீ', 'ு', 'ூ', '்'],
      ['ெ', 'ே', 'ை', 'ொ', 'ோ', 'ௌ', 'கா', 'அம்மா'],
    ],
  },
  hi: {
    code: 'hi',
    label: 'हिन्दी',
    rows: [
      ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ'],
      ['क', 'ख', 'ग', 'घ', 'च', 'ज', 'ट', 'ड', 'त', 'द'],
      ['न', 'प', 'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व', 'स', 'ह'],
      ['ा', 'ि', 'ी', 'ु', 'ू', 'े', 'ै', 'ो', 'ौ', '्', 'ं', 'पानी'],
    ],
  },
  zh: {
    code: 'zh',
    label: '中文',
    rows: [
      ['ā', 'á', 'ǎ', 'à', 'ē', 'é', 'ě', 'è', 'ī', 'í', 'ǐ', 'ì'],
      ['ō', 'ó', 'ǒ', 'ò', 'ū', 'ú', 'ǔ', 'ù', 'mā', 'mǎ'],
      ['你', '好', '谢', '谢谢', '我', '是', '人', '水', '，', '。', '？'],
    ],
  },
  ar: {
    code: 'ar',
    label: 'العربية',
    dir: 'rtl',
    rows: [
      ['ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز'],
      ['س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك'],
      ['ل', 'م', 'ن', 'ه', 'و', 'ي', 'ة', 'ى', 'أ', 'إ', 'ء'],
      ['َ', 'ِ', 'ُ', 'ْ', 'بَ', 'نعم', 'لا', '؟'],
    ],
  },
}

export function getKeyboardLayout(languageCode: string): KeyboardLayout {
  return KEYBOARD_LAYOUTS[languageCode] ?? KEYBOARD_LAYOUTS.en
}

export function applyTextInsertion(
  currentValue: string,
  textToInsert: string,
  selectionStart: number | null,
  selectionEnd: number | null,
): { nextValue: string; nextCursor: number } {
  const start = selectionStart ?? currentValue.length
  const end = selectionEnd ?? start
  const nextValue = currentValue.slice(0, start) + textToInsert + currentValue.slice(end)
  return { nextValue, nextCursor: start + textToInsert.length }
}

export function applyBackspace(
  currentValue: string,
  selectionStart: number | null,
  selectionEnd: number | null,
): { nextValue: string; nextCursor: number } {
  const start = selectionStart ?? currentValue.length
  const end = selectionEnd ?? start
  if (start !== end) {
    return {
      nextValue: currentValue.slice(0, start) + currentValue.slice(end),
      nextCursor: start,
    }
  }
  if (start === 0) return { nextValue: currentValue, nextCursor: 0 }
  const chars = Array.from(currentValue.slice(0, start))
  chars.pop()
  const prefix = chars.join('')
  return {
    nextValue: prefix + currentValue.slice(end),
    nextCursor: prefix.length,
  }
}
