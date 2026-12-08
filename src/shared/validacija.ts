// Provere brojeva koje se lako pogreše pri kucanju.
// Koriste se kao UPOZORENJE u formi (žuto), a ne kao zabrana čuvanja.

/** PIB: 9 cifara, kontrolna cifra po ISO 7064 (MOD 11,10). */
export function ispravanPib(pib: string): boolean {
  if (!/^\d{9}$/.test(pib)) return false
  let s = 10
  for (let i = 0; i < 8; i++) {
    s = (s + Number(pib[i])) % 10
    s = ((s === 0 ? 10 : s) * 2) % 11
  }
  return (11 - s) % 10 === Number(pib[8])
}

/** Matični broj firme: 8 cifara (kontrolnu cifru ne proveravamo). */
export function ispravanMb(mb: string): boolean {
  return /^\d{8}$/.test(mb)
}

/**
 * Tekući račun u punom obliku od 18 cifara: "160-123456-54" → "160000000012345654".
 * Vraća null ako oblik nije prepoznat.
 */
export function punTekuciRacun(racun: string): string | null {
  const t = racun.trim()
  const delovi = t.match(/^(\d{3})-(\d{1,13})-(\d{2})$/)
  if (delovi) return delovi[1] + delovi[2].padStart(13, '0') + delovi[3]
  if (/^\d{18}$/.test(t)) return t
  return null
}

/** Tekući račun: kontrolni broj po ISO 7064 (MOD 97-10). */
export function ispravanTekuciRacun(racun: string): boolean {
  const pun = punTekuciRacun(racun)
  return pun !== null && BigInt(pun) % 97n === 1n
}

/** Poruka upozorenja za polje, ili null ako je sve u redu (prazno polje je u redu). */
export function upozorenjePib(pib: string): string | null {
  if (!pib.trim()) return null
  if (!/^\d{9}$/.test(pib.trim())) return 'PIB ima tačno 9 cifara.'
  return ispravanPib(pib.trim()) ? null : 'Proverite PIB: kontrolna cifra se ne slaže.'
}

export function upozorenjeMb(mb: string): string | null {
  if (!mb.trim()) return null
  return ispravanMb(mb.trim()) ? null : 'Matični broj ima tačno 8 cifara.'
}

export function upozorenjeTekuciRacun(racun: string): string | null {
  if (!racun.trim()) return null
  if (punTekuciRacun(racun) === null) return 'Upišite račun u obliku 160-123456-54.'
  return ispravanTekuciRacun(racun) ? null : 'Proverite tekući račun: kontrolni broj se ne slaže.'
}
