import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { BackspaceIcon, DotsSixVerticalIcon, MinusIcon, CornersOutIcon, XIcon } from '@phosphor-icons/react'
import { applyBackspace, applyTextInsertion, getKeyboardLayout, KEYBOARD_LAYOUTS } from '../lib/keyboardLayouts'

type DockMode = 'bottom-right' | 'bottom-left' | 'float'

type PersistedPrefs = {
  dock: DockMode
  x: number
  y: number
  width: number
  height: number
  minimized: boolean
}

const STORAGE_KEY = 'linguanest:osk-prefs'
const MIN_WIDTH = 360
const MAX_WIDTH = 820
const MIN_HEIGHT = 200
const MAX_HEIGHT = 460

function loadPrefs(): PersistedPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPrefs>
      return {
        dock: parsed.dock === 'bottom-left' || parsed.dock === 'float' ? parsed.dock : 'bottom-right',
        x: typeof parsed.x === 'number' ? parsed.x : 48,
        y: typeof parsed.y === 'number' ? parsed.y : 120,
        width: typeof parsed.width === 'number' ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, parsed.width)) : 520,
        height: typeof parsed.height === 'number' ? Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, parsed.height)) : 280,
        minimized: Boolean(parsed.minimized),
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { dock: 'bottom-right', x: 48, y: 120, width: 520, height: 280, minimized: false }
}

type OnScreenKeyboardProps = {
  languageCode: string
  open: boolean
  onClose: () => void
  value: string
  onChangeValue: (next: string) => void
  targetInputRef?: RefObject<HTMLInputElement | null>
}

export function OnScreenKeyboard({
  languageCode,
  open,
  onClose,
  value,
  onChangeValue,
  targetInputRef,
}: OnScreenKeyboardProps) {
  const [prefs, setPrefs] = useState<PersistedPrefs>(() => loadPrefs())
  const [selectedLang, setSelectedLang] = useState(languageCode)
  const dragState = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)
  const resizeState = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null)

  useEffect(() => {
    setSelectedLang(languageCode)
  }, [languageCode])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
    } catch {
      // Ignore storage errors
    }
  }, [prefs])

  useEffect(() => {
    function onPointerMove(event: PointerEvent) {
      if (dragState.current) {
        const dx = event.clientX - dragState.current.startX
        const dy = event.clientY - dragState.current.startY
        setPrefs((curr) => ({
          ...curr,
          dock: 'float',
          x: Math.max(8, Math.min(window.innerWidth - curr.width - 8, dragState.current!.origX + dx)),
          y: Math.max(8, Math.min(window.innerHeight - 60, dragState.current!.origY + dy)),
        }))
      } else if (resizeState.current) {
        const dx = event.clientX - resizeState.current.startX
        const dy = event.clientY - resizeState.current.startY
        setPrefs((curr) => ({
          ...curr,
          width: Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, resizeState.current!.origW + dx)),
          height: Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, resizeState.current!.origH + dy)),
        }))
      }
    }
    function onPointerUp() {
      dragState.current = null
      resizeState.current = null
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [])

  if (!open) return null

  const layout = getKeyboardLayout(selectedLang)

  function getActiveInput(): HTMLInputElement | null {
    const active = document.activeElement
    if (active instanceof HTMLInputElement && !active.readOnly && !active.disabled) {
      return active
    }
    return targetInputRef?.current ?? null
  }

  function handleInsert(char: string) {
    const input = getActiveInput()
    const { nextValue, nextCursor } = applyTextInsertion(
      value,
      char,
      input?.selectionStart ?? null,
      input?.selectionEnd ?? null,
    )
    onChangeValue(nextValue)
    if (input) {
      input.focus()
      window.requestAnimationFrame(() => {
        try {
          input.setSelectionRange(nextCursor, nextCursor)
        } catch {
          // Ignore if input type does not support selectionRange
        }
      })
    }
  }

  function handleBackspace() {
    const input = getActiveInput()
    const { nextValue, nextCursor } = applyBackspace(
      value,
      input?.selectionStart ?? null,
      input?.selectionEnd ?? null,
    )
    onChangeValue(nextValue)
    if (input) {
      input.focus()
      window.requestAnimationFrame(() => {
        try {
          input.setSelectionRange(nextCursor, nextCursor)
        } catch {
          // Ignore
        }
      })
    }
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('button, select')) return
    const rect = event.currentTarget.parentElement?.getBoundingClientRect()
    dragState.current = {
      startX: event.clientX,
      startY: event.clientY,
      origX: rect?.left ?? prefs.x,
      origY: rect?.top ?? prefs.y,
    }
  }

  function startResize(event: ReactPointerEvent<HTMLButtonElement>) {
    event.stopPropagation()
    resizeState.current = {
      startX: event.clientX,
      startY: event.clientY,
      origW: prefs.width,
      origH: prefs.height,
    }
  }

  const positionStyle =
    prefs.dock === 'bottom-right'
      ? { right: 20, bottom: 20, width: prefs.width, height: prefs.minimized ? 'auto' : prefs.height }
      : prefs.dock === 'bottom-left'
        ? { left: 20, bottom: 20, width: prefs.width, height: prefs.minimized ? 'auto' : prefs.height }
        : { left: prefs.x, top: prefs.y, width: prefs.width, height: prefs.minimized ? 'auto' : prefs.height }

  return (
    <aside
      aria-label={`${layout.label} on-screen keyboard`}
      style={positionStyle}
      className="fixed z-50 hidden flex-col border-2 border-[#1E1B4B] bg-white shadow-[6px_6px_0_0_#1E1B4B] [@media(hover:hover)_and_(pointer:fine)]:flex"
    >
      {/* Draggable Header */}
      <div
        onPointerDown={startDrag}
        className="flex cursor-move select-none items-center justify-between gap-2 border-b-2 border-[#1E1B4B] bg-[#1E1B4B] px-3 py-2 text-white"
      >
        <div className="flex items-center gap-2">
          <DotsSixVerticalIcon size={16} className="text-[#F0E100]" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#F0E100]">Keyboard</span>
          <select
            aria-label="Keyboard language layout"
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value)}
            className="border border-white/30 bg-[#1E1B4B] px-2 py-0.5 text-xs font-bold text-white"
          >
            {Object.values(KEYBOARD_LAYOUTS).map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPrefs((curr) => ({ ...curr, dock: curr.dock === 'bottom-left' ? 'bottom-right' : 'bottom-left' }))}
            title="Switch dock side"
            aria-label="Switch dock side"
            className="border border-white/25 px-2 py-0.5 text-[10px] font-bold text-[#D4CCF7] hover:border-[#F0E100] hover:text-[#F0E100]"
          >
            {prefs.dock === 'bottom-left' ? 'Dock R' : 'Dock L'}
          </button>
          <button
            type="button"
            onClick={() => setPrefs((curr) => ({ ...curr, minimized: !curr.minimized }))}
            aria-label={prefs.minimized ? 'Restore keyboard' : 'Minimize keyboard'}
            className="p-1 text-[#D4CCF7] hover:text-white"
          >
            {prefs.minimized ? <CornersOutIcon size={15} /> : <MinusIcon size={15} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard"
            className="p-1 text-[#D4CCF7] hover:text-[#F0E100]"
          >
            <XIcon size={15} />
          </button>
        </div>
      </div>

      {/* Keys Area */}
      {!prefs.minimized && (
        <div className="relative flex flex-1 flex-col justify-between gap-2 overflow-y-auto bg-[#F5F3FF] p-3" dir={layout.dir ?? 'ltr'}>
          <div className="space-y-1.5">
            {layout.rows.map((row, rowIndex) => (
              <div key={rowIndex} className="flex flex-wrap justify-center gap-1">
                {row.map((char) => (
                  <button
                    key={char}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleInsert(char)}
                    className="min-w-[32px] border-2 border-[#1E1B4B] bg-white px-2 py-1.5 text-sm font-bold text-[#1E1B4B] transition hover:bg-[#EDE9FE] active:bg-[#834DFB] active:text-white"
                  >
                    {char}
                  </button>
                ))}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1" dir="ltr">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleInsert(' ')}
              className="flex-1 border-2 border-[#1E1B4B] bg-white py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#EDE9FE]"
            >
              Space
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleBackspace}
              aria-label="Backspace"
              className="inline-flex items-center gap-1 border-2 border-[#1E1B4B] bg-[#F0E100] px-3 py-1.5 text-xs font-extrabold text-[#1E1B4B] hover:bg-[#e5d600]"
            >
              <BackspaceIcon size={15} /> Back
            </button>
          </div>

          {/* Resize Handle */}
          <button
            type="button"
            onPointerDown={startResize}
            aria-label="Resize keyboard"
            title="Drag to resize"
            className="absolute bottom-0 right-0 size-4 cursor-nwse-resize border-l-2 border-t-2 border-[#1E1B4B] bg-[#834DFB]"
          />
        </div>
      )}
    </aside>
  )
}
