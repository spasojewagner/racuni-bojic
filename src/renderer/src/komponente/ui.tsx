// Osnovni delovi ekrana: dugmad, polja, oznake. Krupni, sa jasnim stanjima.
import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes
} from 'react'

type Varijanta = 'glavno' | 'obicno' | 'tiho' | 'opasno'
type Velicina = 'malo' | 'srednje' | 'veliko'

const VARIJANTE: Record<Varijanta, string> = {
  glavno: 'bg-plava-600 text-white shadow-sm hover:bg-plava-700 active:bg-plava-800',
  obicno: 'bg-white text-tinta border border-linija hover:border-plava-300 hover:bg-plava-50',
  tiho: 'text-plava-700 hover:bg-plava-50',
  opasno: 'bg-white text-crvena border border-crvena/35 hover:bg-crvena/5'
}

const VELICINE: Record<Velicina, string> = {
  malo: 'h-9 px-3 gap-1.5 text-[0.94rem]',
  srednje: 'h-11 px-4 gap-2',
  veliko: 'h-13 px-6 gap-2.5 text-[1.06rem]'
}

interface DugmeProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  varijanta?: Varijanta
  velicina?: Velicina
  ikona?: ReactNode
}

export function Dugme({
  varijanta = 'obicno',
  velicina = 'srednje',
  ikona,
  className = '',
  children,
  ...rest
}: DugmeProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIJANTE[varijanta]} ${VELICINE[velicina]} ${className}`}
      {...rest}
    >
      {ikona}
      {children}
    </button>
  )
}

const OKVIR_POLJA =
  'w-full rounded-lg border bg-white px-3 text-tinta placeholder:text-siva/60 focus:border-plava-500 focus:outline-none focus:ring-3 focus:ring-plava-200 disabled:bg-mleko disabled:text-siva'

function bojaOkvira(greska?: string | null, upozorenje?: string | null): string {
  if (greska) return 'border-crvena'
  if (upozorenje) return 'border-zuta'
  return 'border-linija'
}

function Poruka({
  greska,
  upozorenje,
  pomoc
}: {
  greska?: string | null
  upozorenje?: string | null
  pomoc?: string
}): React.JSX.Element | null {
  if (greska) return <p className="mt-1.5 text-[0.9rem] text-crvena">{greska}</p>
  if (upozorenje) return <p className="mt-1.5 text-[0.9rem] text-zuta">{upozorenje}</p>
  if (pomoc) return <p className="mt-1.5 text-[0.9rem] text-siva">{pomoc}</p>
  return null
}

function Oznaka({
  htmlFor,
  children
}: {
  htmlFor: string
  children: ReactNode
}): React.JSX.Element {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[0.94rem] font-semibold text-tinta">
      {children}
    </label>
  )
}

interface PoljeProps extends InputHTMLAttributes<HTMLInputElement> {
  oznaka: string
  pomoc?: string
  upozorenje?: string | null
  greska?: string | null
}

export const Polje = forwardRef<HTMLInputElement, PoljeProps>(function Polje(
  { oznaka, pomoc, upozorenje, greska, className = '', id, ...rest },
  ref
) {
  const autoId = useId()
  const pid = id ?? autoId
  return (
    <div className={className}>
      <Oznaka htmlFor={pid}>{oznaka}</Oznaka>
      <input
        ref={ref}
        id={pid}
        aria-invalid={greska ? true : undefined}
        className={`h-11 ${OKVIR_POLJA} ${bojaOkvira(greska, upozorenje)}`}
        {...rest}
      />
      <Poruka greska={greska} upozorenje={upozorenje} pomoc={pomoc} />
    </div>
  )
})

interface IzborProps extends SelectHTMLAttributes<HTMLSelectElement> {
  oznaka: string
  pomoc?: string
}

export function Izbor({
  oznaka,
  pomoc,
  className = '',
  id,
  children,
  ...rest
}: IzborProps): React.JSX.Element {
  const autoId = useId()
  const pid = id ?? autoId
  return (
    <div className={className}>
      <Oznaka htmlFor={pid}>{oznaka}</Oznaka>
      <select id={pid} className={`h-11 ${OKVIR_POLJA} border-linija`} {...rest}>
        {children}
      </select>
      <Poruka pomoc={pomoc} />
    </div>
  )
}

interface OblastProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  oznaka: string
  pomoc?: string
}

export function Oblast({
  oznaka,
  pomoc,
  className = '',
  id,
  ...rest
}: OblastProps): React.JSX.Element {
  const autoId = useId()
  const pid = id ?? autoId
  return (
    <div className={className}>
      <Oznaka htmlFor={pid}>{oznaka}</Oznaka>
      <textarea id={pid} rows={3} className={`py-2.5 ${OKVIR_POLJA} border-linija`} {...rest} />
      <Poruka pomoc={pomoc} />
    </div>
  )
}

export function Znacka({
  boja = 'siva',
  children
}: {
  boja?: 'siva' | 'crvena' | 'zelena' | 'plava'
  children: ReactNode
}): React.JSX.Element {
  const stil = {
    siva: 'bg-mleko text-siva border-linija',
    crvena: 'bg-crvena/8 text-crvena border-crvena/25',
    zelena: 'bg-zelena/8 text-zelena border-zelena/25',
    plava: 'bg-plava-50 text-plava-700 border-plava-200'
  }[boja]
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.85rem] font-semibold ${stil}`}
    >
      {children}
    </span>
  )
}

/** Naslov ekrana sa jednim glavnim dugmetom desno. */
export function ZaglavljeEkrana({
  naslov,
  opis,
  akcija
}: {
  naslov: string
  opis?: ReactNode
  akcija?: ReactNode
}): React.JSX.Element {
  return (
    <div className="mb-6 flex items-end justify-between gap-6">
      <div>
        <h1 className="text-[2rem] font-bold leading-tight tracking-tight text-tinta">{naslov}</h1>
        {opis && <p className="mt-1 text-siva">{opis}</p>}
      </div>
      {akcija}
    </div>
  )
}

export function Kartica({
  naslov,
  opis,
  children,
  className = ''
}: {
  naslov?: string
  opis?: ReactNode
  children: ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <section className={`rounded-xl border border-linija bg-white p-6 ${className}`}>
      {naslov && <h2 className="text-[1.2rem] font-bold text-tinta">{naslov}</h2>}
      {opis && <p className="mt-1 text-[0.95rem] text-siva">{opis}</p>}
      <div className={naslov || opis ? 'mt-5' : ''}>{children}</div>
    </section>
  )
}

export function Ucitavanje(): React.JSX.Element {
  return <p className="py-10 text-center text-siva">Učitavam…</p>
}

export function GreskaPoruka({ poruka }: { poruka: string }): React.JSX.Element {
  return (
    <div
      role="alert"
      className="rounded-lg border border-crvena/30 bg-crvena/5 px-4 py-3 text-crvena"
    >
      {poruka}
    </div>
  )
}
