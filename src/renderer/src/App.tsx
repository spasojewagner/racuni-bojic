import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import logo from './assets/logo.webp'
import type { TipDokumenta } from '../../shared/tipovi'
import DokumentiLista from './ekrani/DokumentiLista'
import DokumentForma from './ekrani/DokumentForma'
import KupciEkran from './ekrani/KupciEkran'
import ProizvodiEkran from './ekrani/ProizvodiEkran'
import PodesavanjaEkran from './ekrani/PodesavanjaEkran'
import { PomocDijalog } from './ekrani/PomocDijalog'
import { Dijalog } from './komponente/Dijalog'
import { Dugme } from './komponente/ui'
import {
  IkonaKupci,
  IkonaOtpremnica,
  IkonaPodesavanja,
  IkonaPomoc,
  IkonaProizvodi,
  IkonaRacun
} from './komponente/Ikone'

type Ekran =
  | { vrsta: 'lista'; tip: TipDokumenta; istaknut?: number }
  | { vrsta: 'forma'; tip: TipDokumenta; id?: number }
  | { vrsta: 'kupci' }
  | { vrsta: 'proizvodi' }
  | { vrsta: 'podesavanja' }

function StavkaMenija({
  ikona,
  aktivna,
  onClick,
  children
}: {
  ikona: ReactNode
  aktivna?: boolean
  onClick: () => void
  children: ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={aktivna ? 'page' : undefined}
      className={`flex h-12 items-center gap-3 rounded-lg px-4 text-left text-[1.06rem] font-semibold transition-colors ${
        aktivna
          ? 'bg-white text-plava-700 shadow-sm'
          : 'text-white/90 hover:bg-white/10 hover:text-white'
      }`}
    >
      {ikona}
      {children}
    </button>
  )
}

export default function App(): React.JSX.Element {
  const [ekran, setEkran] = useState<Ekran>({ vrsta: 'lista', tip: 'RACUN' })
  const [cekaPotvrdu, setCekaPotvrdu] = useState<Ekran | 'zatvaranje' | null>(null)
  const [pomoc, setPomoc] = useState(false)
  const [firma, setFirma] = useState('')
  const nesacuvano = useRef(false)

  const postaviNesacuvano = useCallback((v: boolean) => {
    nesacuvano.current = v
  }, [])

  const ucitajFirmu = useCallback(() => {
    window.api.podesavanja
      .procitaj()
      .then((p) => setFirma(p.naziv))
      .catch(() => undefined)
  }, [])
  useEffect(ucitajFirmu, [ucitajFirmu])

  // Zatvaranje programa sa nesačuvanim računom: pitaj pre nego što se izgubi uneto.
  useEffect(() => {
    const preZatvaranja = (e: BeforeUnloadEvent): void => {
      if (nesacuvano.current) {
        e.preventDefault()
        e.returnValue = false
        setCekaPotvrdu('zatvaranje')
      }
    }
    window.addEventListener('beforeunload', preZatvaranja)
    return () => window.removeEventListener('beforeunload', preZatvaranja)
  }, [])

  const idi = (novi: Ekran): void => {
    if (nesacuvano.current) {
      setCekaPotvrdu(novi)
      return
    }
    setEkran(novi)
  }

  function izadjiBezCuvanja(): void {
    const cilj = cekaPotvrdu
    nesacuvano.current = false
    setCekaPotvrdu(null)
    if (cilj === 'zatvaranje') window.close()
    else if (cilj) setEkran(cilj)
  }

  const aktivnoDokumenti = (tip: TipDokumenta): boolean =>
    (ekran.vrsta === 'lista' || ekran.vrsta === 'forma') && ekran.tip === tip

  let sadrzaj: ReactNode
  if (ekran.vrsta === 'lista') {
    sadrzaj = (
      <DokumentiLista
        key={`lista-${ekran.tip}`}
        tip={ekran.tip}
        istaknutId={ekran.istaknut}
        onNovi={() => idi({ vrsta: 'forma', tip: ekran.tip })}
        onOtvori={(id) => idi({ vrsta: 'forma', tip: ekran.tip, id })}
      />
    )
  } else if (ekran.vrsta === 'forma') {
    sadrzaj = (
      <DokumentForma
        key={`forma-${ekran.tip}-${ekran.id ?? 'novi'}`}
        tip={ekran.tip}
        id={ekran.id}
        postaviNesacuvano={postaviNesacuvano}
        onNazad={() => idi({ vrsta: 'lista', tip: ekran.tip })}
        onGotovo={(d) => setEkran({ vrsta: 'lista', tip: d.tip, istaknut: d.id })}
      />
    )
  } else if (ekran.vrsta === 'kupci') {
    sadrzaj = <KupciEkran />
  } else if (ekran.vrsta === 'proizvodi') {
    sadrzaj = <ProizvodiEkran />
  } else {
    sadrzaj = <PodesavanjaEkran onSacuvano={ucitajFirmu} />
  }

  return (
    <div className="flex h-screen">
      <aside className="flex w-64 shrink-0 flex-col bg-plava-700 text-white">
        <div className="flex items-center gap-3 px-5 pt-6 pb-7">
          <img src={logo} alt="" className="w-[4.6rem] shrink-0" />
          <div>
            <div className="text-[1.15rem] font-bold leading-tight">{firma}</div>
            <div className="text-[0.9rem] text-plava-100">Računi i otpremnice</div>
          </div>
        </div>
        <nav className="flex flex-col gap-1 px-3" aria-label="Glavni meni">
          <StavkaMenija
            ikona={<IkonaRacun />}
            aktivna={aktivnoDokumenti('RACUN')}
            onClick={() => idi({ vrsta: 'lista', tip: 'RACUN' })}
          >
            Računi
          </StavkaMenija>
          <StavkaMenija
            ikona={<IkonaOtpremnica />}
            aktivna={aktivnoDokumenti('OTPREMNICA')}
            onClick={() => idi({ vrsta: 'lista', tip: 'OTPREMNICA' })}
          >
            Otpremnice
          </StavkaMenija>
          <div className="my-3 border-t border-white/15" />
          <StavkaMenija
            ikona={<IkonaKupci />}
            aktivna={ekran.vrsta === 'kupci'}
            onClick={() => idi({ vrsta: 'kupci' })}
          >
            Kupci
          </StavkaMenija>
          <StavkaMenija
            ikona={<IkonaProizvodi />}
            aktivna={ekran.vrsta === 'proizvodi'}
            onClick={() => idi({ vrsta: 'proizvodi' })}
          >
            Proizvodi
          </StavkaMenija>
          <StavkaMenija
            ikona={<IkonaPodesavanja />}
            aktivna={ekran.vrsta === 'podesavanja'}
            onClick={() => idi({ vrsta: 'podesavanja' })}
          >
            Podešavanja
          </StavkaMenija>
        </nav>
        <div className="mt-auto px-3 pb-5">
          <StavkaMenija ikona={<IkonaPomoc />} onClick={() => setPomoc(true)}>
            Pomoć
          </StavkaMenija>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[80rem] px-10 pt-8">{sadrzaj}</div>
        <div className="h-8" />
      </main>

      {pomoc && <PomocDijalog onZatvori={() => setPomoc(false)} />}

      <Dijalog
        naslov="Izmene nisu sačuvane"
        otvoren={cekaPotvrdu !== null}
        onZatvori={() => setCekaPotvrdu(null)}
        dugmad={
          <>
            <Dugme onClick={izadjiBezCuvanja}>
              {cekaPotvrdu === 'zatvaranje' ? 'Zatvori bez čuvanja' : 'Izađi bez čuvanja'}
            </Dugme>
            <Dugme varijanta="glavno" onClick={() => setCekaPotvrdu(null)}>
              Ostani da sačuvam
            </Dugme>
          </>
        }
      >
        <p className="text-[1.05rem]">
          Na ovom ekranu ima izmena koje niste sačuvali. Ako izađete, one se gube. Da biste ih
          zadržali, ostanite i kliknite „Sačuvaj“.
        </p>
      </Dijalog>
    </div>
  )
}
