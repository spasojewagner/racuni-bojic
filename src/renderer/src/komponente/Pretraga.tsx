// Polje sa pretragom: kucate deo naziva („kaj“), strelicama birate, Enter potvrđuje.
import { forwardRef, useEffect, useId, useMemo, useRef, useState } from 'react'
import { zaPretragu } from '../../../shared/dokument'
import { IkonaStrelicaDole } from './Ikone'

export interface Opcija {
  id: number
  naslov: string
  opis?: string
}

type Red =
  | { vrsta: 'opcija'; opcija: Opcija }
  | { vrsta: 'slobodno'; tekst: string }
  | { vrsta: 'akcija'; tekst: string }

interface Props {
  opcije: Opcija[]
  izabrano: Opcija | null
  onIzbor: (o: Opcija) => void
  /** Dozvoljava stavku koje nema na spisku (npr. „Prevoz“). */
  onSlobodanTekst?: (tekst: string) => void
  /** Npr. „Dodaj novog kupca „Mira““. */
  dodatnaAkcija?: { tekst: (upit: string) => string; onClick: (upit: string) => void }
  placeholder?: string
  ariaLabel: string
  greska?: boolean
  disabled?: boolean
  autoFocus?: boolean
  id?: string
}

export const Pretraga = forwardRef<HTMLInputElement, Props>(function Pretraga(
  {
    opcije,
    izabrano,
    onIzbor,
    onSlobodanTekst,
    dodatnaAkcija,
    placeholder,
    ariaLabel,
    greska,
    disabled,
    autoFocus,
    id
  },
  ref
) {
  const [otvoreno, setOtvoreno] = useState(false)
  const [upit, setUpit] = useState('')
  const [kucao, setKucao] = useState(false)
  const [aktivan, setAktivan] = useState(0)
  const listaRef = useRef<HTMLUListElement>(null)
  const listaId = useId()

  const redovi = useMemo<Red[]>(() => {
    const u = zaPretragu(upit.trim())
    const filtrirane =
      kucao && u
        ? opcije.filter((o) => zaPretragu(`${o.naslov} ${o.opis ?? ''}`).includes(u))
        : opcije
    const r: Red[] = filtrirane.map((opcija) => ({ vrsta: 'opcija', opcija }))
    const tekst = upit.trim()
    if (kucao && tekst) {
      const tacno = opcije.some((o) => zaPretragu(o.naslov) === u)
      if (onSlobodanTekst && !tacno) r.push({ vrsta: 'slobodno', tekst })
      if (dodatnaAkcija) r.push({ vrsta: 'akcija', tekst })
    }
    return r
  }, [opcije, upit, kucao, onSlobodanTekst, dodatnaAkcija])

  useEffect(() => {
    const el = listaRef.current?.children[aktivan] as HTMLElement | undefined
    el?.scrollIntoView({ block: 'nearest' })
  }, [aktivan, otvoreno])

  function izaberi(red: Red | undefined): void {
    if (!red) return
    setOtvoreno(false)
    setKucao(false)
    if (red.vrsta === 'opcija') onIzbor(red.opcija)
    else if (red.vrsta === 'slobodno') onSlobodanTekst?.(red.tekst)
    else dodatnaAkcija?.onClick(red.tekst)
  }

  function naTaster(e: React.KeyboardEvent<HTMLInputElement>): void {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!otvoreno) setOtvoreno(true)
      else setAktivan((a) => Math.min(a + 1, redovi.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setAktivan((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      if (otvoreno && redovi.length > 0) {
        e.preventDefault()
        izaberi(redovi[aktivan])
      }
    } else if (e.key === 'Escape') {
      if (otvoreno) {
        e.stopPropagation()
        setOtvoreno(false)
        setKucao(false)
      }
    }
  }

  const prikaz = otvoreno ? upit : (izabrano?.naslov ?? '')

  return (
    <div className="relative">
      <input
        ref={ref}
        id={id}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={otvoreno}
        aria-controls={listaId}
        aria-autocomplete="list"
        autoComplete="off"
        autoFocus={autoFocus}
        disabled={disabled}
        placeholder={placeholder}
        value={prikaz}
        onFocus={(e) => {
          setUpit(izabrano?.naslov ?? '')
          setKucao(false)
          setAktivan(0)
          setOtvoreno(true)
          e.currentTarget.select()
        }}
        onBlur={() => {
          setOtvoreno(false)
          setKucao(false)
        }}
        onChange={(e) => {
          setUpit(e.target.value)
          setKucao(true)
          setAktivan(0)
          setOtvoreno(true)
        }}
        onKeyDown={naTaster}
        className={`h-11 w-full rounded-lg border bg-white pr-9 pl-3 text-tinta placeholder:text-siva/60 focus:border-plava-500 focus:outline-none focus:ring-3 focus:ring-plava-200 disabled:bg-mleko disabled:text-siva ${
          greska ? 'border-crvena' : 'border-linija'
        }`}
      />
      <IkonaStrelicaDole
        velicina={18}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-siva"
      />
      {otvoreno && redovi.length > 0 && (
        <ul
          ref={listaRef}
          id={listaId}
          role="listbox"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute top-full right-0 left-0 z-40 mt-1 max-h-72 overflow-y-auto rounded-lg border border-linija bg-white py-1 shadow-xl"
        >
          {redovi.map((red, i) => (
            <li
              key={red.vrsta === 'opcija' ? `o${red.opcija.id}` : red.vrsta}
              role="option"
              aria-selected={i === aktivan}
              onMouseEnter={() => setAktivan(i)}
              onClick={() => izaberi(red)}
              className={`cursor-pointer px-3 py-2 ${i === aktivan ? 'bg-plava-50' : ''} ${
                red.vrsta !== 'opcija' ? 'border-t border-linija font-semibold text-plava-700' : ''
              }`}
            >
              {red.vrsta === 'opcija' && (
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-tinta">{red.opcija.naslov}</span>
                  {red.opcija.opis && (
                    <span className="broj shrink-0 text-[0.9rem] text-siva">{red.opcija.opis}</span>
                  )}
                </div>
              )}
              {red.vrsta === 'slobodno' && <>Upiši „{red.tekst}“ (stavka van spiska)</>}
              {red.vrsta === 'akcija' && dodatnaAkcija?.tekst(red.tekst)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
})
