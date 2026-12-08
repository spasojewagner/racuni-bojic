// Zod šeme: main proces proverava SVAKI ulaz koji stigne iz ekrana,
// pa loš podatak ne može da stigne do baze. Poruke su za korisnika, na srpskom.
import { z } from 'zod'

const tekst = (max: number): z.ZodString => z.string().trim().max(max, `Najviše ${max} znakova.`)
const datum = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Datum nije ispravan.')
const id = z.number().int().positive()
const MAX_PARA = 10_000_000_000 // 100 miliona dinara

// zajedničko za IPC (Electron) i demo u browseru
export const Id = z.number().int().positive()
export const Godina = z.number().int().min(2000).max(2100)
export const Datum = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const TipSema = z.enum(['RACUN', 'OTPREMNICA'])

export const KupacUnosSema = z.object({
  id: id.optional(),
  naziv: tekst(200).min(1, 'Upišite naziv kupca.'),
  adresa: tekst(200),
  mesto: tekst(100),
  pib: tekst(9).refine((v) => v === '' || /^\d{9}$/.test(v), 'PIB ima tačno 9 cifara.'),
  mb: tekst(8).refine((v) => v === '' || /^\d{8}$/.test(v), 'Matični broj ima tačno 8 cifara.'),
  telefon: tekst(50),
  email: tekst(100),
  napomena: tekst(500)
})

export const ProizvodUnosSema = z.object({
  id: id.optional(),
  sifra: tekst(30),
  naziv: tekst(200).min(1, 'Upišite naziv proizvoda.'),
  jm: tekst(10).min(1, 'Izaberite jedinicu mere.'),
  cenaPara: z
    .number()
    .int('Cena nije ispravna.')
    .min(0, 'Cena ne može biti negativna.')
    .max(MAX_PARA, 'Cena je prevelika.'),
  pdvStopa: z.number().int().min(0).max(100)
})

export const StavkaUnosSema = z.object({
  proizvodId: id.nullable(),
  sifra: tekst(30),
  naziv: tekst(200).min(1, 'Svaka stavka mora da ima naziv.'),
  jm: tekst(10).min(1, 'Svaka stavka mora da ima jedinicu mere.'),
  kolicina: z
    .number()
    .gt(0, 'Količina mora da bude veća od nule.')
    .max(1_000_000, 'Količina je prevelika.'),
  cenaPara: z
    .number()
    .int('Cena nije ispravna.')
    .min(0, 'Cena ne može biti negativna.')
    .max(MAX_PARA, 'Cena je prevelika.'),
  rabatProcenat: z.number().min(0).max(100),
  pdvStopa: z.number().int().min(0).max(100)
})

export const DokumentUnosSema = z.object({
  id: id.optional(),
  tip: TipSema,
  redniBroj: z
    .number({ error: 'Upišite broj.' })
    .int('Broj mora da bude ceo broj.')
    .min(1, 'Broj mora da bude veći od nule.')
    .max(999_999, 'Broj je prevelik.')
    .optional(),
  kupacId: z.number({ error: 'Izaberite kupca.' }).int().positive('Izaberite kupca.'),
  datumIzdavanja: datum,
  datumPrometa: datum,
  rokPlacanja: datum.nullable(),
  mestoIzdavanja: tekst(100),
  mestoIsporuke: tekst(200),
  napomena: tekst(1000),
  stavke: z
    .array(StavkaUnosSema)
    .min(1, 'Dodajte bar jednu stavku.')
    .max(200, 'Najviše 200 stavki.')
})

export const PodesavanjaSema = z.object({
  naziv: tekst(200).min(1, 'Upišite naziv gazdinstva.'),
  opis: tekst(200),
  adresa: tekst(200),
  mesto: tekst(100),
  pib: tekst(9),
  mb: tekst(8),
  bpg: tekst(20),
  tekuciRacun: tekst(30),
  telefon: tekst(50),
  email: tekst(100),
  izdao: tekst(100),
  uSistemuPdv: z.boolean(),
  napomenaPdv: tekst(300),
  mestoIzdavanja: tekst(100),
  brojPrimeraka: z.number().int().min(1).max(3),
  dodatniBackupFolder: z.string().max(1000)
})

export const StornoSema = z.object({
  id,
  razlog: tekst(300).min(1, 'Upišite zašto stornirate.')
})

export const BrojacSema = z.object({
  tip: TipSema,
  godina: z.number().int().min(2000).max(2100),
  sledeci: z
    .number()
    .int('Broj mora da bude ceo.')
    .min(1, 'Broj mora da bude najmanje 1.')
    .max(999_999)
})

/** Prva poruka iz Zod greške, za prikaz korisniku. */
export function porukaGreske(greska: unknown): string {
  if (greska instanceof z.ZodError) return greska.issues[0]?.message ?? 'Podaci nisu ispravni.'
  if (greska instanceof Error) return greska.message
  return String(greska)
}
