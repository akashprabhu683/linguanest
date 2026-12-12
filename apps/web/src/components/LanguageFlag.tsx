type LanguageFlagProps = {
  code: string
}

export function LanguageFlag({ code }: LanguageFlagProps) {
  return (
    <img
      src={`/flags/${code}.svg`}
      alt=""
      aria-hidden="true"
      className="h-5 w-7 shrink-0 border border-[#1E1B4B]/15 object-cover"
      loading="eager"
      decoding="async"
    />
  )
}
