import { useEffect, useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IkonaZatvori } from './Ikone'

interface Props {
  naslov: string
  otvoren: boolean
  onZatvori: () => void
  children: ReactNode
  dugmad?: ReactNode
  sirina?: string
}

/** Prozorčić preko ekrana. Esc ili „Otkaži“ ga zatvara; klik pored ne briše uneto. */
export function Dijalog({
  naslov,
  otvoren,
  onZatvori,
  children,
  dugmad,
  sirina = 'max-w-xl'
}: Props): React.JSX.Element | null {
  const id = useId()
  useEffect(() => {
    if (!otvoren) return
    const naTaster = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onZatvori()
    }
    window.addEventListener('keydown', naTaster)
    return () => window.removeEventListener('keydown', naTaster)
  }, [otvoren, onZatvori])

  if (!otvoren) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-tinta/45 p-6 pt-[7vh]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className={`w-full ${sirina} rounded-2xl bg-white shadow-2xl`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-linija px-6 py-4">
          <h2 id={id} className="text-[1.3rem] font-bold text-tinta">
            {naslov}
          </h2>
          <button
            type="button"
            aria-label="Zatvori"
            onClick={onZatvori}
            className="rounded-lg p-2 text-siva hover:bg-mleko hover:text-tinta"
          >
            <IkonaZatvori />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {dugmad && (
          <div className="flex justify-end gap-3 rounded-b-2xl border-t border-linija bg-mleko/70 px-6 py-4">
            {dugmad}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
