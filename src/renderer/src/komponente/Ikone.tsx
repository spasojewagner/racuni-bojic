// Jednostavne ikone (linijske, 24×24). Bez dodatnih paketa.
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { velicina?: number }

function Osnova({ velicina = 20, children, ...rest }: P): React.JSX.Element {
  return (
    <svg
      width={velicina}
      height={velicina}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const IkonaRacun = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M6 3h9l4 4v14l-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2L6 21z" />
    <path d="M9 9h6M9 13h6M9 17h3" />
  </Osnova>
)
export const IkonaOtpremnica = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" />
    <circle cx="7" cy="18" r="1.8" />
    <circle cx="17.5" cy="18" r="1.8" />
  </Osnova>
)
export const IkonaKupci = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3.5 19c.7-3.2 3-5 5.5-5s4.8 1.8 5.5 5" />
    <path d="M16 5.3a3 3 0 0 1 0 5.6M17.5 14.3c1.6.6 2.7 2.2 3 4.7" />
  </Osnova>
)
export const IkonaProizvodi = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M12 3 4 7v10l8 4 8-4V7z" />
    <path d="m4 7 8 4 8-4M12 11v10" />
  </Osnova>
)
export const IkonaPodesavanja = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Osnova>
)
export const IkonaPomoc = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8M12 17.2h.01" />
  </Osnova>
)
export const IkonaPlus = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M12 5v14M5 12h14" />
  </Osnova>
)
export const IkonaStampa = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
    <path d="M7 14h10v7H7z" />
  </Osnova>
)
export const IkonaIzmeni = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="m13.5 6.5 4 4" />
  </Osnova>
)
export const IkonaPretraga = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </Osnova>
)
export const IkonaNazad = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Osnova>
)
export const IkonaZatvori = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Osnova>
)
export const IkonaArhiva = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4" />
  </Osnova>
)
export const IkonaFolder = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" />
  </Osnova>
)
export const IkonaStorno = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m5.6 5.6 12.8 12.8" />
  </Osnova>
)
export const IkonaKanta = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M4 7h16" />
    <path d="M9.5 7V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7" />
    <path d="M6.5 7l.9 12.6a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4L17.5 7" />
    <path d="M10 11v6M14 11v6" />
  </Osnova>
)
export const IkonaKopija = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M9 9h11v11H9z" />
    <path d="M5 15H4V4h11v1" />
  </Osnova>
)
export const IkonaSat = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Osnova>
)
export const IkonaStrelicaDole = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="m6 9 6 6 6-6" />
  </Osnova>
)
export const IkonaCuvanje = (p: P): React.JSX.Element => (
  <Osnova {...p}>
    <path d="M5 3h11l3 3v15H5z" />
    <path d="M8 3v5h7V3M8 21v-7h8v7" />
  </Osnova>
)
