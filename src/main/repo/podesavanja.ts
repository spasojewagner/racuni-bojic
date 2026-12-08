import type { Brojac, FirmaSnimak, Podesavanja, TipDokumenta } from '../../shared/tipovi'
import { formatBrojDokumenta } from '../../shared/dokument'
import { type Baza, izvrsi, jedan } from '../db/baza'

interface PodesavanjaRed {
  naziv: string
  opis: string
  adresa: string
  mesto: string
  pib: string
  mb: string
  bpg: string
  tekuci_racun: string
  telefon: string
  email: string
  izdao: string
  u_sistemu_pdv: number
  napomena_pdv: string
  mesto_izdavanja: string
  broj_primeraka: number
  dodatni_backup_folder: string
}

export function procitajPodesavanja(db: Baza): Podesavanja {
  const r = jedan<PodesavanjaRed>(db, 'SELECT * FROM podesavanja WHERE id = 1')
  if (!r) throw new Error('Podešavanja nisu pronađena.')
  return {
    naziv: r.naziv,
    opis: r.opis,
    adresa: r.adresa,
    mesto: r.mesto,
    pib: r.pib,
    mb: r.mb,
    bpg: r.bpg,
    tekuciRacun: r.tekuci_racun,
    telefon: r.telefon,
    email: r.email,
    izdao: r.izdao,
    uSistemuPdv: r.u_sistemu_pdv === 1,
    napomenaPdv: r.napomena_pdv,
    mestoIzdavanja: r.mesto_izdavanja,
    brojPrimeraka: r.broj_primeraka,
    dodatniBackupFolder: r.dodatni_backup_folder
  }
}

export function sacuvajPodesavanja(db: Baza, p: Podesavanja): Podesavanja {
  izvrsi(
    db,
    `UPDATE podesavanja SET naziv = :naziv, opis = :opis, adresa = :adresa, mesto = :mesto, pib = :pib, mb = :mb,
       bpg = :bpg, tekuci_racun = :racun, telefon = :telefon, email = :email, izdao = :izdao,
       u_sistemu_pdv = :pdv, napomena_pdv = :napomena, mesto_izdavanja = :mestoIzd, broj_primeraka = :primerci,
       dodatni_backup_folder = :dodatni
     WHERE id = 1`,
    {
      naziv: p.naziv,
      opis: p.opis,
      adresa: p.adresa,
      mesto: p.mesto,
      pib: p.pib,
      mb: p.mb,
      bpg: p.bpg,
      racun: p.tekuciRacun,
      telefon: p.telefon,
      email: p.email,
      izdao: p.izdao,
      pdv: p.uSistemuPdv ? 1 : 0,
      napomena: p.napomenaPdv,
      mestoIzd: p.mestoIzdavanja,
      primerci: p.brojPrimeraka,
      dodatni: p.dodatniBackupFolder
    }
  )
  return procitajPodesavanja(db)
}

export function postaviDodatniBackupFolder(db: Baza, folder: string): void {
  izvrsi(db, 'UPDATE podesavanja SET dodatni_backup_folder = :f WHERE id = 1', { f: folder })
}

export function snimakFirme(p: Podesavanja): FirmaSnimak {
  return {
    naziv: p.naziv,
    opis: p.opis,
    adresa: p.adresa,
    mesto: p.mesto,
    pib: p.pib,
    mb: p.mb,
    bpg: p.bpg,
    tekuciRacun: p.tekuciRacun,
    telefon: p.telefon,
    email: p.email,
    izdao: p.izdao,
    uSistemuPdv: p.uSistemuPdv,
    napomenaPdv: p.napomenaPdv
  }
}

const TIPOVI: TipDokumenta[] = ['RACUN', 'OTPREMNICA']

/**
 * Sledeći broj za datu godinu: veći od početnog broja godine i od najvećeg postojećeg.
 * Ništa se ne „troši“ unapred, pa posle brisanja poslednjeg dokumenta njegov broj opet dolazi na red.
 */
export function brojaci(db: Baza, godina: number): Brojac[] {
  return TIPOVI.map((tip) => {
    const b = jedan<{ pocetni: number }>(
      db,
      'SELECT pocetni FROM brojaci WHERE tip = :tip AND godina = :godina',
      { tip, godina }
    )
    const max = jedan<{ m: number | null }>(
      db,
      'SELECT MAX(redni_broj) AS m FROM dokumenti WHERE tip = :tip AND godina = :godina',
      { tip, godina }
    )
    const poslednjiIzdat = max?.m ?? null
    const sledeci = Math.max(b?.pocetni ?? 1, (poslednjiIzdat ?? 0) + 1)
    return { tip, godina, sledeci, poslednjiIzdat }
  })
}

/** Iz Podešavanja: od kog broja se nastavlja (npr. posle papirnih računa). */
export function postaviBrojac(db: Baza, tip: TipDokumenta, godina: number, sledeci: number): void {
  const b = brojaci(db, godina).find((x) => x.tip === tip)
  if (b?.poslednjiIzdat && sledeci <= b.poslednjiIzdat) {
    const poslednji = formatBrojDokumenta(tip, b.poslednjiIzdat, godina)
    throw new Error(`Broj mora da bude veći od poslednjeg izdatog (${poslednji}).`)
  }
  izvrsi(
    db,
    `INSERT INTO brojaci (tip, godina, pocetni) VALUES (:tip, :godina, :sledeci)
     ON CONFLICT (tip, godina) DO UPDATE SET pocetni = excluded.pocetni`,
    { tip, godina, sledeci }
  )
}
