import { beforeEach, describe, expect, test } from 'vitest'
import { type Baza, izvrsi, jedan, migriraj, otvoriBazu, svi } from '../src/main/db/baza'
import { upisiPocetnePodatke } from '../src/main/db/pocetniPodaci'
import { MIGRACIJE } from '../src/main/db/migracije'
import { listaKupaca, sacuvajKupca } from '../src/main/repo/kupci'
import { listaProizvoda } from '../src/main/repo/proizvodi'
import {
  brojaci,
  postaviBrojac,
  procitajPodesavanja,
  sacuvajPodesavanja
} from '../src/main/repo/podesavanja'
import {
  istorijaDokumenta,
  listaDokumenata,
  obrisiDokument,
  poslednjaCena,
  procitajDokument,
  sacuvajDokument,
  sledeciBroj,
  stornirajDokument
} from '../src/main/repo/dokumenti'
import type { DokumentUnos } from '../src/shared/tipovi'

let db: Baza
let kupacId: number
let kajmakId: number

const racun = (izmene: Partial<DokumentUnos> = {}): DokumentUnos => ({
  tip: 'RACUN',
  kupacId,
  datumIzdavanja: '2026-10-17',
  datumPrometa: '2026-10-17',
  rokPlacanja: null,
  mestoIzdavanja: 'Požega',
  mestoIsporuke: 'Požega',
  napomena: '',
  stavke: [
    {
      proizvodId: kajmakId,
      sifra: '',
      naziv: 'Mladi kajmak',
      jm: 'kg',
      kolicina: 12,
      cenaPara: 100000,
      rabatProcenat: 0,
      pdvStopa: 0
    }
  ],
  ...izmene
})

beforeEach(() => {
  db = otvoriBazu(':memory:')
  migriraj(db)
  upisiPocetnePodatke(db, 2026)
  kupacId = listaKupaca(db)[0].id
  kajmakId = listaProizvoda(db).find((p) => p.naziv === 'Mladi kajmak')!.id
})

describe('početni podaci', () => {
  test('gazdinstvo, proizvodi iz Excela i brojači nastavljaju papir', () => {
    expect(procitajPodesavanja(db).naziv).toBe('PG Bojić MD')
    expect(listaProizvoda(db)).toHaveLength(5)
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('229/26')
    expect(sledeciBroj(db, 'OTPREMNICA', 2026).broj).toBe('005/26')
    expect(sledeciBroj(db, 'RACUN', 2027).broj).toBe('1/27')
  })
  test('drugi poziv ne duplira podatke', () => {
    upisiPocetnePodatke(db, 2026)
    expect(listaProizvoda(db)).toHaveLength(5)
  })
})

describe('izdavanje', () => {
  test('novi račun dobija 229/26, sledeći 230/26', () => {
    const prvi = sacuvajDokument(db, racun())
    expect(prvi.broj).toBe('229/26')
    expect(prvi.ukupnoPara).toBe(1200000)
    expect(prvi.kupac.naziv).toBe('SZR „Primer“')
    expect(prvi.firma.tekuciRacun).toBe('160-123456-54')
    expect(sacuvajDokument(db, racun()).broj).toBe('230/26')
    expect(listaDokumenata(db, 'RACUN', 2026).map((d) => d.broj)).toEqual(['230/26', '229/26'])
  })
  test('otpremnica ima svoj brojač', () => {
    sacuvajDokument(db, racun())
    expect(sacuvajDokument(db, racun({ tip: 'OTPREMNICA' })).broj).toBe('005/26')
  })
  test('snimak: promena kupca posle izdavanja ne menja stari račun', () => {
    const d = sacuvajDokument(db, racun())
    sacuvajKupca(db, { ...listaKupaca(db)[0], naziv: 'Novi naziv', adresa: 'Nova 1' })
    expect(procitajDokument(db, d.id).kupac.naziv).toBe('SZR „Primer“')
  })
  test('neuspešno čuvanje ne troši broj (transakcija)', () => {
    expect(() => sacuvajDokument(db, racun({ kupacId: 9999 }))).toThrow(/Kupac nije pronađen/)
    expect(sacuvajDokument(db, racun()).broj).toBe('229/26')
  })
})

describe('izmena računa', () => {
  test('menja se sadržaj, broj ostaje, stara verzija ide u istoriju', () => {
    const d = sacuvajDokument(db, racun())
    const izmenjen = sacuvajDokument(db, {
      ...racun(),
      id: d.id,
      stavke: [{ ...racun().stavke[0], kolicina: 15 }]
    })
    expect(izmenjen.broj).toBe('229/26')
    expect(izmenjen.ukupnoPara).toBe(1500000)
    expect(izmenjen.brojIzmena).toBe(1)
    expect(izmenjen.izmenjeno).not.toBeNull()
    const ist = istorijaDokumenta(db, d.id)
    expect(ist).toHaveLength(1)
    expect(ist[0].ukupnoPara).toBe(1200000)
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('230/26')
  })
  test('godina ne može da se promeni', () => {
    const d = sacuvajDokument(db, racun())
    expect(() => sacuvajDokument(db, racun({ id: d.id, datumIzdavanja: '2027-01-02' }))).toThrow(
      /2026/
    )
  })
  test('storniran račun ne može da se menja', () => {
    const d = sacuvajDokument(db, racun())
    const s = stornirajDokument(db, d.id, 'Pogrešan kupac')
    expect(s.status).toBe('STORNIRAN')
    expect(s.stornoRazlog).toBe('Pogrešan kupac')
    expect(() => sacuvajDokument(db, racun({ id: d.id }))).toThrow(/storniran/)
    expect(() => stornirajDokument(db, d.id, 'opet')).toThrow(/već storniran/)
  })
})

describe('pametna cena i brojači', () => {
  test('poslednja cena za kupca, storno se ne računa', () => {
    expect(poslednjaCena(db, kupacId, kajmakId)).toBeNull()
    sacuvajDokument(db, racun())
    expect(poslednjaCena(db, kupacId, kajmakId)).toBe(100000)
    const skuplji = sacuvajDokument(
      db,
      racun({ stavke: [{ ...racun().stavke[0], cenaPara: 110000 }] })
    )
    expect(poslednjaCena(db, kupacId, kajmakId)).toBe(110000)
    stornirajDokument(db, skuplji.id, 'greška')
    expect(poslednjaCena(db, kupacId, kajmakId)).toBe(100000)
  })
  test('brojač ne može ispod poslednjeg izdatog', () => {
    sacuvajDokument(db, racun())
    expect(() => postaviBrojac(db, 'RACUN', 2026, 229)).toThrow(/229\/26/)
    postaviBrojac(db, 'RACUN', 2026, 300)
    expect(brojaci(db, 2026).find((b) => b.tip === 'RACUN')!.sledeci).toBe(300)
    expect(sacuvajDokument(db, racun()).broj).toBe('300/26')
  })
  test('podešavanja se čuvaju i ulaze u nove račune', () => {
    sacuvajPodesavanja(db, { ...procitajPodesavanja(db), adresa: 'Selo bb', bpg: '123456789012' })
    const d = sacuvajDokument(db, racun())
    expect(d.firma.adresa).toBe('Selo bb')
    expect(d.firma.bpg).toBe('123456789012')
  })
})

describe('tekst na računu (želja gazdinstva)', () => {
  test('nova instalacija: bez opisa ispod naziva, nova napomena o PDV-u', () => {
    const p = procitajPodesavanja(db)
    expect(p.opis).toBe('')
    expect(p.napomenaPdv).toBe('PG Bojić MD nije u sistemu PDV-a.')
    expect(sacuvajDokument(db, racun()).firma.napomenaPdv).toBe('PG Bojić MD nije u sistemu PDV-a.')
  })

  const staraBaza = (opis: string, napomena: string): Baza => {
    const stara = otvoriBazu(':memory:')
    stara.exec(MIGRACIJE[0])
    stara.exec('PRAGMA user_version = 1')
    izvrsi(
      stara,
      'INSERT INTO podesavanja (id, naziv, opis, napomena_pdv) VALUES (1, :n, :o, :p)',
      {
        n: 'PG Bojić MD',
        o: opis,
        p: napomena
      }
    )
    migriraj(stara)
    return stara
  }

  test('postojeća instalacija sa starim tekstom dobija novi', () => {
    const p = procitajPodesavanja(
      staraBaza('Poljoprivredno gazdinstvo', 'Poljoprivredno gazdinstvo nije u sistemu PDV-a.')
    )
    expect(p.opis).toBe('')
    expect(p.napomenaPdv).toBe('PG Bojić MD nije u sistemu PDV-a.')
  })

  test('tekst koji je korisnik već sam promenio ostaje', () => {
    const p = procitajPodesavanja(staraBaza('Mlekara', 'Moja napomena.'))
    expect(p.opis).toBe('Mlekara')
    expect(p.napomenaPdv).toBe('Moja napomena.')
  })
})

describe('ručni broj (Bojić bira broj)', () => {
  const brojevi = (): string[] => listaDokumenata(db, 'RACUN', 2026).map((d) => d.broj)

  test('nov račun sa upisanim brojem; sledeći nastavlja od najvećeg', () => {
    expect(sacuvajDokument(db, racun({ redniBroj: 250 })).broj).toBe('250/26')
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('251/26')
    expect(sacuvajDokument(db, racun()).broj).toBe('251/26')
  })

  test('popunjavanje rupe ili starog papirnog broja ne pomera sledeći broj', () => {
    sacuvajDokument(db, racun())
    sacuvajDokument(db, racun({ redniBroj: 231 }))
    expect(sacuvajDokument(db, racun({ redniBroj: 230 })).broj).toBe('230/26')
    expect(sacuvajDokument(db, racun({ redniBroj: 100 })).broj).toBe('100/26')
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('232/26')
  })

  test('zauzet broj: jasna poruka, ništa se ne upisuje', () => {
    sacuvajDokument(db, racun())
    expect(() => sacuvajDokument(db, racun({ redniBroj: 229 }))).toThrow(
      'Račun 229/26 već postoji (SZR „Primer“, 17.10.2026.). Upišite drugi broj.'
    )
    expect(brojevi()).toEqual(['229/26'])
  })

  test('otpremnica: broj sa nulama, zauzet broj za otpremnicu', () => {
    const o = sacuvajDokument(db, racun({ tip: 'OTPREMNICA', redniBroj: 7 }))
    expect(o.broj).toBe('007/26')
    expect(() => sacuvajDokument(db, racun({ tip: 'OTPREMNICA', redniBroj: 7 }))).toThrow(
      /Otpremnica 007\/26 već postoji/
    )
    // isti broj računa je slobodan: brojači su odvojeni
    expect(sacuvajDokument(db, racun({ redniBroj: 7 })).broj).toBe('7/26')
  })

  test('izmena broja postojećeg računa; istorija pamti stari broj', () => {
    const d = sacuvajDokument(db, racun())
    sacuvajDokument(db, racun())
    const pre = sacuvajDokument(db, racun({ id: d.id, redniBroj: 300 }))
    expect(pre.broj).toBe('300/26')
    expect(pre.redniBroj).toBe(300)
    expect(brojevi()).toEqual(['300/26', '230/26'])
    const ist = svi<{ podaci: string }>(db, 'SELECT podaci FROM dokument_istorija')
    expect(JSON.parse(ist[0].podaci).broj).toBe('229/26')
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('301/26')
    // vraćanje na manji broj: sledeći se opet računa iz postojećih
    sacuvajDokument(db, racun({ id: d.id, redniBroj: 229 }))
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('231/26')
  })

  test('izmena na zauzet broj se odbija, a ista vrednost broja nije greška', () => {
    const a = sacuvajDokument(db, racun())
    sacuvajDokument(db, racun())
    expect(() => sacuvajDokument(db, racun({ id: a.id, redniBroj: 230 }))).toThrow(
      /230\/26 već postoji/
    )
    expect(sacuvajDokument(db, racun({ id: a.id, redniBroj: 229, napomena: 'x' })).broj).toBe(
      '229/26'
    )
  })
})

describe('brisanje', () => {
  test('obrisan poslednji: nestaje sa spiska, a njegov broj ponovo dolazi na red', () => {
    sacuvajDokument(db, racun())
    const b = sacuvajDokument(db, racun())
    const obrisan = obrisiDokument(db, b.id)
    expect(obrisan.broj).toBe('230/26')
    expect(listaDokumenata(db, 'RACUN', 2026).map((d) => d.broj)).toEqual(['229/26'])
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('230/26')
    expect(sacuvajDokument(db, racun()).broj).toBe('230/26')
  })

  test('obrisan jedini račun: broj se vraća na početak godine (229 iz papira)', () => {
    const a = sacuvajDokument(db, racun())
    obrisiDokument(db, a.id)
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('229/26')
  })

  test('obrisan iz sredine: rupa ostaje i može ručno da se popuni', () => {
    const a = sacuvajDokument(db, racun())
    sacuvajDokument(db, racun())
    obrisiDokument(db, a.id)
    expect(sledeciBroj(db, 'RACUN', 2026).broj).toBe('231/26')
    expect(sacuvajDokument(db, racun({ redniBroj: 229 })).broj).toBe('229/26')
  })

  test('briše se i izmenjen i storniran; ceo dokument ostaje sačuvan u obrisani_dokumenti', () => {
    const a = sacuvajDokument(db, racun())
    sacuvajDokument(db, racun({ id: a.id, napomena: 'izmena' }))
    obrisiDokument(db, a.id)
    const b = sacuvajDokument(db, racun())
    stornirajDokument(db, b.id, 'greška')
    obrisiDokument(db, b.id)

    expect(listaDokumenata(db, 'RACUN', 2026)).toHaveLength(0)
    expect(jedan<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM stavke')?.n).toBe(0)
    expect(jedan<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM dokument_istorija')?.n).toBe(0)
    const arhiva = svi<{ broj: string; podaci: string }>(
      db,
      'SELECT broj, podaci FROM obrisani_dokumenti ORDER BY id'
    )
    expect(arhiva.map((r) => r.broj)).toEqual(['229/26', '229/26'])
    const prvi = JSON.parse(arhiva[0].podaci)
    expect(prvi.dokument.napomena).toBe('izmena')
    expect(prvi.dokument.stavke).toHaveLength(1)
    expect(prvi.istorija).toHaveLength(1)
    expect(JSON.parse(arhiva[1].podaci).dokument.status).toBe('STORNIRAN')
  })

  test('nepostojeći dokument', () => {
    expect(() => obrisiDokument(db, 999)).toThrow('Dokument nije pronađen.')
  })
})

describe('nadogradnja brojača (migracija 3)', () => {
  /** Baza kakvu ostavlja verzija 1.1: brojač je „poslednji + 1“. */
  const bazaVerzije11 = (sledeci: number, redniBrojevi: number[]): Baza => {
    const b = otvoriBazu(':memory:')
    b.exec(MIGRACIJE[0])
    b.exec(MIGRACIJE[1])
    b.exec('PRAGMA user_version = 2')
    izvrsi(b, "INSERT INTO podesavanja (id, naziv) VALUES (1, 'PG Bojić MD')")
    izvrsi(b, "INSERT INTO kupci (naziv) VALUES ('SZR „Primer“')")
    izvrsi(
      b,
      "INSERT INTO brojaci (tip, godina, sledeci) VALUES ('RACUN', 2026, :s), ('OTPREMNICA', 2026, 5)",
      {
        s: sledeci
      }
    )
    for (const r of redniBrojevi)
      izvrsi(
        b,
        `INSERT INTO dokumenti (tip, godina, redni_broj, broj, datum_izdavanja, datum_prometa,
           kupac_id, kupac_snimak, firma_snimak, ukupno_para)
         VALUES ('RACUN', 2026, :r, :broj, '2026-10-23', '2026-10-23', 1, '{"naziv":"SZR „Primer“"}', '{}', 100)`,
        { r, broj: `${r}/26` }
      )
    migriraj(b)
    return b
  }

  test('računi 229 i 230 (brojač 231): početak godine se vraća na 229', () => {
    const b = bazaVerzije11(231, [229, 230])
    expect(jedan<{ p: number }>(b, "SELECT pocetni AS p FROM brojaci WHERE tip = 'RACUN'")?.p).toBe(
      229
    )
    expect(sledeciBroj(b, 'RACUN', 2026).broj).toBe('231/26')
    obrisiDokument(b, 2)
    expect(sledeciBroj(b, 'RACUN', 2026).broj).toBe('230/26')
    expect(sledeciBroj(b, 'OTPREMNICA', 2026).broj).toBe('005/26')
  })

  test('ručno preskočen broj iz Podešavanja ostaje', () => {
    const b = bazaVerzije11(300, [229, 230])
    expect(sledeciBroj(b, 'RACUN', 2026).broj).toBe('300/26')
  })
})
