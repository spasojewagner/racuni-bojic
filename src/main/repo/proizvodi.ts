import type { Proizvod, ProizvodUnos } from '../../shared/tipovi'
import { type Baza, izvrsi, jedan, svi } from '../db/baza'

interface ProizvodRed {
  id: number
  sifra: string
  naziv: string
  jm: string
  cena_para: number
  pdv_stopa: number
  aktivan: number
}

const uProizvod = (r: ProizvodRed): Proizvod => ({
  id: r.id,
  sifra: r.sifra,
  naziv: r.naziv,
  jm: r.jm,
  cenaPara: r.cena_para,
  pdvStopa: r.pdv_stopa,
  aktivan: r.aktivan === 1
})

export function listaProizvoda(db: Baza): Proizvod[] {
  return svi<ProizvodRed>(
    db,
    'SELECT * FROM proizvodi ORDER BY aktivan DESC, naziv COLLATE NOCASE'
  ).map(uProizvod)
}

export function procitajProizvod(db: Baza, id: number): Proizvod {
  const r = jedan<ProizvodRed>(db, 'SELECT * FROM proizvodi WHERE id = :id', { id })
  if (!r) throw new Error('Proizvod nije pronađen.')
  return uProizvod(r)
}

export function sacuvajProizvod(db: Baza, p: ProizvodUnos): Proizvod {
  const v = { sifra: p.sifra, naziv: p.naziv, jm: p.jm, cena: p.cenaPara, pdv: p.pdvStopa }
  if (p.id) {
    const { promena } = izvrsi(
      db,
      `UPDATE proizvodi SET sifra = :sifra, naziv = :naziv, jm = :jm, cena_para = :cena, pdv_stopa = :pdv,
         izmenjeno = datetime('now', 'localtime')
       WHERE id = :id`,
      { ...v, id: p.id }
    )
    if (!promena) throw new Error('Proizvod nije pronađen.')
    return procitajProizvod(db, p.id)
  }
  const { noviId } = izvrsi(
    db,
    'INSERT INTO proizvodi (sifra, naziv, jm, cena_para, pdv_stopa) VALUES (:sifra, :naziv, :jm, :cena, :pdv)',
    v
  )
  return procitajProizvod(db, noviId)
}

/** Proizvod se ne briše (pojavljuje se na starim računima), nego se arhivira. */
export function postaviAktivanProizvod(db: Baza, id: number, aktivan: boolean): void {
  izvrsi(
    db,
    "UPDATE proizvodi SET aktivan = :a, izmenjeno = datetime('now', 'localtime') WHERE id = :id",
    {
      a: aktivan ? 1 : 0,
      id
    }
  )
}
