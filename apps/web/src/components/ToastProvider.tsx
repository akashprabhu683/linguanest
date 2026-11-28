import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'

type ToastNotice = {
  id: number
  message: string
  targetId?: string
  targetLabel?: string
}

type ToastContextValue = {
  showError: (message: string, targetId?: string, targetLabel?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<ToastNotice | null>(null)

  const showError = useCallback((message: string, targetId?: string, targetLabel?: string) => {
    setNotice({ id: Date.now(), message, targetId, targetLabel })
  }, [])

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
    <ToastContext.Provider value={{ showError }}>
      {children}
      {notice && (
        <div key={notice.id} className="fixed bottom-5 right-5 z-[100] w-[min(92vw,390px)]" role="alert" aria-live="assertive">
          <div className="rounded-2xl border border-red-200 bg-white p-4 shadow-[0_18px_60px_-18px_rgba(40,20,20,0.35)]">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-red-50 text-red-700" aria-hidden="true">!</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#20383a]">Something needs your attention</p>
                <p className="mt-1 text-sm leading-5 text-[#52616b]">{notice.message}</p>
                {notice.targetId && <button onClick={goToTarget} className="mt-3 text-sm font-bold text-[#28645c] underline underline-offset-4">Go to {notice.targetLabel ?? 'the problem'}</button>}
              </div>
              <button onClick={() => setNotice(null)} aria-label="Dismiss error" className="rounded-full px-2 py-1 text-lg leading-none text-[#75817f] hover:bg-[#f2f5ef]">×</button>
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
