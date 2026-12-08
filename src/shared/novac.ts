// Novac, količine i datumi. PRAVILO: novac se čuva i računa u PARAMA (ceo broj).
// Nikad float za novac: 0.1 + 0.2 !== 0.3, a 1,005 kg × 100 din mora da bude 100,50.

const grupisi = (s: string): string => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** 1200000 → "12.000,00" */
export function formatIznos(para: number): string {
  const abs = Math.abs(para)
  const dinari = Math.floor(abs / 100)
  const p = abs % 100
  return (para < 0 ? '-' : '') + grupisi(String(dinari)) + ',' + String(p).padStart(2, '0')
}

/** 12 → "12,00" · 12.5 → "12,50" · 0.125 → "0,125" · (3, 'kom') → "3" */
export function formatKolicina(kolicina: number, jm = ''): string {
  if (jm === 'kom' && Number.isInteger(kolicina)) return grupisi(String(kolicina))
  const milli = Math.round(Math.abs(kolicina) * 1000)
  const ceo = Math.floor(milli / 1000)
  let dec = String(milli % 1000).padStart(3, '0')
  if (dec.endsWith('0')) dec = dec.slice(0, 2)
  return (kolicina < 0 ? '-' : '') + grupisi(String(ceo)) + ',' + dec
}

/** Količina za polje za unos: 12 → "12", 12.5 → "12,5" */
export function kolicinaZaUnos(kolicina: number): string {
  return String(Math.round(kolicina * 1000) / 1000).replace('.', ',')
}

/** "2026-10-17" → "17.10.2026." */
export function formatDatum(iso: string | null | undefined): string {
  if (!iso) return ''
  const [g, m, d] = iso.slice(0, 10).split('-')
  return `${d}.${m}.${g}.`
}

/** "2026-10-17 21:43:04" → "17.10.2026. u 21:43" */
export function formatDatumVreme(s: string | null | undefined): string {
  if (!s) return ''
  return `${formatDatum(s)} u ${s.slice(11, 16)}`
}

/** Današnji datum po lokalnom vremenu, "YYYY-MM-DD". */
export function danasISO(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dan = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${dan}`
}

/**
 * Čita broj kako ga ljudi kucaju: "1000", "1.000", "1.000,50", "12,5", "12.5".
 * Za cenu je "1.000" hiljadu; za količinu je "1.5" jedan i po.
 */
export function procitajBroj(tekst: string, vrsta: 'cena' | 'kolicina'): number | null {
  let t = tekst.trim().replace(/\s/g, '')
  if (t === '' || !/^-?[\d.,]+$/.test(t)) return null
  const zarezi = (t.match(/,/g) ?? []).length
  const tacke = (t.match(/\./g) ?? []).length
  if (zarezi && tacke) {
    t =
      t.lastIndexOf(',') > t.lastIndexOf('.')
        ? t.replace(/\./g, '').replace(',', '.')
        : t.replace(/,/g, '')
  } else if (zarezi) {
    t = zarezi > 1 ? t.replace(/,/g, '') : t.replace(',', '.')
  } else if (tacke > 1) {
    t = t.replace(/\./g, '')
  } else if (tacke === 1 && vrsta === 'cena' && /^-?\d{1,3}\.\d{3}$/.test(t)) {
    t = t.replace('.', '')
  }
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/** "1.000,50" → 100050 para; prazno ili neispravno → null */
export function procitajCenu(tekst: string): number | null {
  const n = procitajBroj(tekst, 'cena')
  return n === null ? null : Math.round(n * 100)
}

/** "12,5" → 12.5 (zaokruženo na 3 decimale); prazno ili neispravno → null */
export function procitajKolicinu(tekst: string): number | null {
  const n = procitajBroj(tekst, 'kolicina')
  return n === null ? null : Math.round(n * 1000) / 1000
}

/** Celobrojno deljenje sa zaokruživanjem "pola naviše" (radi i za negativne). */
function podeliZaokruzi(brojilac: number, imenilac: number): number {
  const znak = brojilac < 0 ? -1 : 1
  return znak * Math.floor((Math.abs(brojilac) + imenilac / 2) / imenilac)
}

export interface ObracunStavke {
  bruto: number
  rabat: number
  osnovica: number
  pdv: number
  ukupno: number
}

export interface StavkaZaObracun {
  kolicina: number
  cenaPara: number
  rabatProcenat?: number
  pdvStopa?: number
}

/** Obračun jedne stavke; sve vrednosti su u parama. */
export function obracunStavke({
  kolicina,
  cenaPara,
  rabatProcenat = 0,
  pdvStopa = 0
}: StavkaZaObracun): ObracunStavke {
  const kolicinaMilli = Math.round(kolicina * 1000)
  const bruto = podeliZaokruzi(kolicinaMilli * cenaPara, 1000)
  const rabat = podeliZaokruzi(bruto * Math.round(rabatProcenat * 100), 10000)
  const osnovica = bruto - rabat
  const pdv = podeliZaokruzi(osnovica * pdvStopa, 100)
  return { bruto, rabat, osnovica, pdv, ukupno: osnovica + pdv }
}

/** Obračun celog dokumenta: stavke sa iznosima i zbirovi. */
export function obracunDokumenta<T extends StavkaZaObracun>(
  stavke: T[]
): { redovi: (T & ObracunStavke)[]; zbir: ObracunStavke } {
  const zbir: ObracunStavke = { bruto: 0, rabat: 0, osnovica: 0, pdv: 0, ukupno: 0 }
  const redovi = stavke.map((s) => {
    const o = obracunStavke(s)
    zbir.bruto += o.bruto
    zbir.rabat += o.rabat
    zbir.osnovica += o.osnovica
    zbir.pdv += o.pdv
    zbir.ukupno += o.ukupno
    return { ...s, ...o }
  })
  return { redovi, zbir }
}
