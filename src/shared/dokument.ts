import type { TipDokumenta } from './tipovi'

export const NAZIV_TIPA: Record<TipDokumenta, string> = {
  RACUN: 'Račun',
  OTPREMNICA: 'Otpremnica'
}

/** „Storniraj račun“ / „Storniraj otpremnicu“ */
export const AKUZATIV_TIPA: Record<TipDokumenta, string> = {
  RACUN: 'račun',
  OTPREMNICA: 'otpremnicu'
}

/** Slaganje po rodu: račun je „sačuvan“, otpremnica je „sačuvana“. */
export function poRodu(tip: TipDokumenta, muskiOblik: string): string {
  return tip === 'RACUN' ? muskiOblik : `${muskiOblik}a`
}

export const JEDINICE_MERE = ['kg', 'kom', 'l', 'g', 'pak'] as const

/** Račun: "229/26". Otpremnica: "005/26" (kao u dosadašnjem Excel-u). */
export function formatBrojDokumenta(tip: TipDokumenta, redniBroj: number, godina: number): string {
  const yy = String(godina % 100).padStart(2, '0')
  const redni = tip === 'OTPREMNICA' ? String(redniBroj).padStart(3, '0') : String(redniBroj)
  return `${redni}/${yy}`
}

export function godinaIzDatuma(iso: string): number {
  return Number(iso.slice(0, 4))
}

/** Za pretragu bez obzira na velika slova i kvačice: "Požega" → "pozega", "Đorđe" → "djordje". */
export function zaPretragu(s: string): string {
  return s
    .toLowerCase()
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}
