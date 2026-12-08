import { describe, expect, test } from 'vitest'
import {
  ispravanPib,
  ispravanTekuciRacun,
  punTekuciRacun,
  upozorenjePib,
  upozorenjeTekuciRacun
} from '../src/shared/validacija'
import { formatBrojDokumenta, zaPretragu } from '../src/shared/dokument'

describe('tekući račun', () => {
  test('račun sa ručnog računa prolazi kontrolu mod 97', () => {
    expect(punTekuciRacun('160-123456-54')).toBe('160000000012345654')
    expect(ispravanTekuciRacun('160-123456-54')).toBe(true)
    expect(ispravanTekuciRacun('340-0000032459851-35')).toBe(true)
  })
  test('greška u jednoj cifri se otkriva', () => {
    expect(ispravanTekuciRacun('160-123457-54')).toBe(false)
    expect(upozorenjeTekuciRacun('160-123457-54')).toMatch(/kontrolni broj/)
    expect(upozorenjeTekuciRacun('abc')).toMatch(/obliku/)
    expect(upozorenjeTekuciRacun('')).toBeNull()
  })
})

describe('PIB', () => {
  test('kontrolna cifra (ISO 7064 MOD 11,10)', () => {
    // pravimo ispravan PIB: za svaku osnovu tačno jedna kontrolna cifra prolazi
    const osnova = '10405213'
    const prolaze = [...'0123456789'].filter((c) => ispravanPib(osnova + c))
    expect(prolaze).toHaveLength(1)
    expect(upozorenjePib(osnova + prolaze[0])).toBeNull()
    const pogresna = String((Number(prolaze[0]) + 1) % 10)
    expect(upozorenjePib(osnova + pogresna)).toMatch(/kontrolna cifra/)
  })
  test('oblik', () => {
    expect(upozorenjePib('12345')).toMatch(/9 cifara/)
    expect(upozorenjePib('')).toBeNull()
  })
})

describe('brojevi dokumenata i pretraga', () => {
  test('format broja', () => {
    expect(formatBrojDokumenta('RACUN', 229, 2026)).toBe('229/26')
    expect(formatBrojDokumenta('OTPREMNICA', 5, 2026)).toBe('005/26')
  })
  test('pretraga bez kvačica', () => {
    expect(zaPretragu('Požega')).toBe('pozega')
    expect(zaPretragu('ĐURĐEVAČA Čačak')).toBe('djurdjevaca cacak')
  })
})
