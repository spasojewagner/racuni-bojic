// Kratke poruke u vrhu ekrana (ne pokrivaju dugmad za čuvanje): „Račun 229/26 je sačuvan.“
// Ispod su prozora za potvrdu (z-40 < z-50), da ne prekriju pitanje „Obriši račun …?“.
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { ObavestenjaCtx, type ObavestenjaApi } from './obavestenjaKontekst'

type Vrsta = 'uspeh' | 'greska'
interface Obavestenje {
  id: number
  vrsta: Vrsta
  tekst: string
}

let sledeciId = 1

export function ObavestenjaProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [lista, setLista] = useState<Obavestenje[]>([])

  const dodaj = useCallback((vrsta: Vrsta, tekst: string) => {
    const id = sledeciId++
    setLista((l) => [...l, { id, vrsta, tekst }].slice(-3))
    setTimeout(
      () => setLista((l) => l.filter((o) => o.id !== id)),
      vrsta === 'greska' ? 8000 : 4000
    )
  }, [])

  const vrednost = useMemo<ObavestenjaApi>(
    () => ({ uspeh: (t) => dodaj('uspeh', t), greska: (t) => dodaj('greska', t) }),
    [dodaj]
  )

  return (
    <ObavestenjaCtx.Provider value={vrednost}>
      {children}
      <div
        className="pointer-events-none fixed top-4 left-[calc(50%+8rem)] z-40 flex w-[28rem] -translate-x-1/2 flex-col gap-2"
        aria-live="polite"
      >
        {lista.map((o) => (
          <div
            key={o.id}
            role={o.vrsta === 'greska' ? 'alert' : 'status'}
            className={`pointer-events-auto rounded-xl border border-l-4 border-linija bg-white px-5 py-3.5 text-[1rem] shadow-lg ${
              o.vrsta === 'uspeh' ? 'border-l-zelena text-tinta' : 'border-l-crvena text-crvena'
            }`}
          >
            {o.tekst}
          </div>
        ))}
      </div>
    </ObavestenjaCtx.Provider>
  )
}
