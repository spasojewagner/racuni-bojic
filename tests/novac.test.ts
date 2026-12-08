import { describe, expect, test } from 'vitest'
import {
  formatDatum,
  formatIznos,
  formatKolicina,
  kolicinaZaUnos,
  obracunDokumenta,
  obracunStavke,
  procitajCenu,
  procitajKolicinu
} from '../src/shared/novac'
import { brojSlovima, iznosSlovima } from '../src/shared/slovima'

describe('formatiranje', () => {
  test('iznos', () => {
    expect(formatIznos(1200000)).toBe('12.000,00')
    expect(formatIznos(5)).toBe('0,05')
    expect(formatIznos(123456789)).toBe('1.234.567,89')
    expect(formatIznos(-1200000)).toBe('-12.000,00')
  })
  test('količina', () => {
    expect(formatKolicina(12)).toBe('12,00')
    expect(formatKolicina(12.5)).toBe('12,50')
    expect(formatKolicina(0.125)).toBe('0,125')
    expect(formatKolicina(3, 'kom')).toBe('3')
    expect(kolicinaZaUnos(12.5)).toBe('12,5')
  })
  test('datum', () => {
    expect(formatDatum('2026-10-17')).toBe('17.10.2026.')
    expect(formatDatum(null)).toBe('')
  })
})

describe('čitanje brojeva kako ih ljudi kucaju', () => {
  test('cena', () => {
    expect(procitajCenu('1000')).toBe(100000)
    expect(procitajCenu('1.000')).toBe(100000)
    expect(procitajCenu('1.000,50')).toBe(100050)
    expect(procitajCenu('1000,5')).toBe(100050)
    expect(procitajCenu('12.5')).toBe(1250)
    expect(procitajCenu('1.234.567')).toBe(123456700)
    expect(procitajCenu('')).toBeNull()
    expect(procitajCenu('abc')).toBeNull()
  })
  test('količina', () => {
    expect(procitajKolicinu('12')).toBe(12)
    expect(procitajKolicinu('12,5')).toBe(12.5)
    expect(procitajKolicinu('1.5')).toBe(1.5)
    expect(procitajKolicinu('0,125')).toBe(0.125)
    expect(procitajKolicinu('')).toBeNull()
  })
})

describe('obračun u parama', () => {
  test('račun sa slike: 12 kg × 1.000 = 12.000', () => {
    expect(obracunStavke({ kolicina: 12, cenaPara: 100000 }).ukupno).toBe(1200000)
  })
  test('nema float grešaka', () => {
    expect(obracunStavke({ kolicina: 1.005, cenaPara: 10000 }).bruto).toBe(10050)
    expect(obracunStavke({ kolicina: 0.3, cenaPara: 33333 }).bruto).toBe(10000)
  })
  test('rabat i PDV', () => {
    const o = obracunStavke({ kolicina: 10, cenaPara: 35000, rabatProcenat: 2.5, pdvStopa: 10 })
    expect(o).toEqual({ bruto: 350000, rabat: 8750, osnovica: 341250, pdv: 34125, ukupno: 375375 })
  })
  test('Excel otpremnica 004/26', () => {
    const { zbir } = obracunDokumenta([
      { kolicina: 1, cenaPara: 50000 },
      { kolicina: 100, cenaPara: 35000 },
      { kolicina: 4, cenaPara: 120000 }
    ])
    expect(zbir.ukupno).toBe(4030000)
  })
})

describe('iznos slovima', () => {
  test.each([
    [0, 'nula'],
    [21, 'dvadeset jedan'],
    [1000, 'hiljadu'],
    [1250, 'hiljadu dvesta pedeset'],
    [2000, 'dve hiljade'],
    [12000, 'dvanaest hiljada'],
    [21000, 'dvadeset jedna hiljada'],
    [22000, 'dvadeset dve hiljade'],
    [1000000, 'jedan milion'],
    [1234567, 'jedan milion dvesta trideset četiri hiljade petsto šezdeset sedam']
  ])('%i → %s', (n, ocekivano) => {
    expect(brojSlovima(n)).toBe(ocekivano)
  })
  test('dinari i pare', () => {
    expect(iznosSlovima(1200000)).toBe('Dvanaest hiljada dinara i 00/100')
    expect(iznosSlovima(2100)).toBe('Dvadeset jedan dinar i 00/100')
    expect(iznosSlovima(125050)).toBe('Hiljadu dvesta pedeset dinara i 50/100')
  })
})
