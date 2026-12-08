import type { Kupac, KupacUnos } from '../../shared/tipovi'
import { type Baza, izvrsi, jedan, svi } from '../db/baza'

interface KupacRed {
  id: number
  naziv: string
  adresa: string
  mesto: string
  pib: string
  mb: string
  telefon: string
  email: string
  napomena: string
  aktivan: number
}

const uKupca = (r: KupacRed): Kupac => ({
  id: r.id,
  naziv: r.naziv,
  adresa: r.adresa,
  mesto: r.mesto,
  pib: r.pib,
  mb: r.mb,
  telefon: r.telefon,
  email: r.email,
  napomena: r.napomena,
  aktivan: r.aktivan === 1
})

export function listaKupaca(db: Baza): Kupac[] {
  return svi<KupacRed>(db, 'SELECT * FROM kupci ORDER BY aktivan DESC, naziv COLLATE NOCASE').map(
    uKupca
  )
}

export function procitajKupca(db: Baza, id: number): Kupac {
  const r = jedan<KupacRed>(db, 'SELECT * FROM kupci WHERE id = :id', { id })
  if (!r) throw new Error('Kupac nije pronađen.')
  return uKupca(r)
}

export function sacuvajKupca(db: Baza, k: KupacUnos): Kupac {
  const p = {
    naziv: k.naziv,
    adresa: k.adresa,
    mesto: k.mesto,
    pib: k.pib,
    mb: k.mb,
    telefon: k.telefon,
    email: k.email,
    napomena: k.napomena
  }
  if (k.id) {
    const { promena } = izvrsi(
      db,
      `UPDATE kupci SET naziv = :naziv, adresa = :adresa, mesto = :mesto, pib = :pib, mb = :mb,
         telefon = :telefon, email = :email, napomena = :napomena, izmenjeno = datetime('now', 'localtime')
       WHERE id = :id`,
      { ...p, id: k.id }
    )
    if (!promena) throw new Error('Kupac nije pronađen.')
    return procitajKupca(db, k.id)
  }
  const { noviId } = izvrsi(
    db,
    `INSERT INTO kupci (naziv, adresa, mesto, pib, mb, telefon, email, napomena)
     VALUES (:naziv, :adresa, :mesto, :pib, :mb, :telefon, :email, :napomena)`,
    p
  )
  return procitajKupca(db, noviId)
}

/** Kupac se ne briše (na njega pokazuju stari računi), nego se arhivira. */
export function postaviAktivanKupac(db: Baza, id: number, aktivan: boolean): void {
  izvrsi(
    db,
    "UPDATE kupci SET aktivan = :a, izmenjeno = datetime('now', 'localtime') WHERE id = :id",
    {
      a: aktivan ? 1 : 0,
      id
    }
  )
}
