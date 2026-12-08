import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react'

export type SelectOption = {
  value: string
  label: string
  description?: string
}

type CustomSelectProps = {
  id?: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  ariaLabel?: string
  className?: string
  compact?: boolean
}

export function CustomSelect({
  id,
  value,
  options,
  onChange,
  placeholder = 'Choose an option',
  disabled = false,
  ariaLabel,
  className = '',
  compact = false,
}: CustomSelectProps) {
  const generatedId = useId()
  const listboxId = id ? `${id}-listbox` : `select-${generatedId}-listbox`
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, options.findIndex(option => option.value === value)))
  const selectedIndex = options.findIndex(option => option.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined

  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  useEffect(() => {
    if (!open) setActiveIndex(Math.max(0, selectedIndex))
  }, [open, selectedIndex])

  function choose(option: SelectOption) {
    onChange(option.value)
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
        return
      }
      setActiveIndex(current => event.key === 'ArrowDown'
        ? Math.min(options.length - 1, current + 1)
        : Math.max(0, current - 1))
    } else if (event.key === 'Home' && open) {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End' && open) {
      event.preventDefault()
      setActiveIndex(Math.max(0, options.length - 1))
    } else if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault()
      const option = options[activeIndex]
      if (option) choose(option)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
    }
  }

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open && options[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => setOpen(current => !current)}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-3 border-2 border-[#1E1B4B] bg-white text-left font-semibold text-[#1E1B4B] shadow-[3px_3px_0_0_#D4CCF7] transition-[border-color,box-shadow,background-color] duration-150 hover:border-[#834DFB] hover:bg-[#F9F8FF] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#834DFB] disabled:cursor-not-allowed disabled:opacity-50 ${compact ? 'min-h-10 px-3 py-2 text-sm' : 'min-h-12 px-4 py-3 text-sm'} `}
      >
        <span className="min-w-0 truncate">{selected?.label ?? placeholder}</span>
        <CaretDownIcon size={18} weight="bold" className={`shrink-0 text-[#834DFB] transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel ? `${ariaLabel} options` : 'Options'}
          className="absolute left-0 top-[calc(100%+7px)] z-[70] max-h-64 w-full min-w-0 overflow-y-auto border-2 border-[#1E1B4B] bg-white p-1.5 shadow-[5px_5px_0_0_#1E1B4B] ln-select-menu"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value
            const isActive = index === activeIndex
            return (
              <button
                key={option.value}
                id={`${listboxId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(option)}
                className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm transition-colors ${isSelected ? 'bg-[#EDE9FE] font-extrabold text-[#1E1B4B]' : isActive ? 'bg-[#F5F3FF] font-bold text-[#1E1B4B]' : 'font-medium text-[#4C477A] hover:bg-[#F5F3FF] hover:text-[#1E1B4B]'}`}
              >
                <span className="min-w-0">{option.label}{option.description && <span className="ml-2 text-xs font-normal text-[#666194]">{option.description}</span>}</span>
                {isSelected && <CheckIcon size={16} weight="bold" className="shrink-0 text-[#834DFB]" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
