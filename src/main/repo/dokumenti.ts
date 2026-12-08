// Računi i otpremnice: izdavanje, izmena (uz istoriju), ručni broj, storno i brisanje.
import type {
  Dokument,
  DokumentRed,
  DokumentUnos,
  FirmaSnimak,
  IstorijaRed,
  KupacSnimak,
  Stavka,
  StatusDokumenta,
  TipDokumenta
} from '../../shared/tipovi'
import { formatDatum, obracunDokumenta } from '../../shared/novac'
import { formatBrojDokumenta, godinaIzDatuma, NAZIV_TIPA, poRodu } from '../../shared/dokument'
import { type Baza, izvrsi, jedan, svi, uTransakciji } from '../db/baza'
import { procitajKupca } from './kupci'
import { brojaci, procitajPodesavanja, snimakFirme } from './podesavanja'

interface DokumentDbRed {
  id: number
  tip: TipDokumenta
  godina: number
  redni_broj: number
  broj: string
  status: StatusDokumenta
  datum_izdavanja: string
  datum_prometa: string
  rok_placanja: string | null
  mesto_izdavanja: string
  mesto_isporuke: string
  kupac_id: number | null
  kupac_snimak: string
  firma_snimak: string
  ukupno_para: number
  napomena: string
  storno_razlog: string
  kreirano: string
  izmenjeno: string | null
}

interface StavkaDbRed {
  rb: number
  proizvod_id: number | null
  sifra: string
  naziv: string
  jm: string
  kolicina: number
  cena_para: number
  rabat_procenat: number
  pdv_stopa: number
  iznos_para: number
}

const uRed = (r: DokumentDbRed): DokumentRed => ({
  id: r.id,
  tip: r.tip,
  broj: r.broj,
  redniBroj: r.redni_broj,
  godina: r.godina,
  status: r.status,
  datumIzdavanja: r.datum_izdavanja,
  kupacId: r.kupac_id,
  kupacNaziv: (JSON.parse(r.kupac_snimak) as KupacSnimak).naziv,
  ukupnoPara: r.ukupno_para,
  izmenjeno: r.izmenjeno
})

const uStavku = (r: StavkaDbRed): Stavka => ({
  rb: r.rb,
  proizvodId: r.proizvod_id,
  sifra: r.sifra,
  naziv: r.naziv,
  jm: r.jm,
  kolicina: r.kolicina,
  cenaPara: r.cena_para,
  rabatProcenat: r.rabat_procenat,
  pdvStopa: r.pdv_stopa,
  iznosPara: r.iznos_para
})

export function listaDokumenata(db: Baza, tip: TipDokumenta, godina: number): DokumentRed[] {
  return svi<DokumentDbRed>(
    db,
    'SELECT * FROM dokumenti WHERE tip = :tip AND godina = :godina ORDER BY redni_broj DESC',
    { tip, godina }
  ).map(uRed)
}

export function godineDokumenata(db: Baza, tip: TipDokumenta): number[] {
  return svi<{ godina: number }>(
    db,
    'SELECT DISTINCT godina FROM dokumenti WHERE tip = :tip ORDER BY godina DESC',
    {
      tip
    }
  ).map((r) => r.godina)
}

export function procitajDokument(db: Baza, id: number): Dokument {
  const r = jedan<DokumentDbRed>(db, 'SELECT * FROM dokumenti WHERE id = :id', { id })
  if (!r) throw new Error('Dokument nije pronađen.')
  const stavke = svi<StavkaDbRed>(db, 'SELECT * FROM stavke WHERE dokument_id = :id ORDER BY rb', {
    id
  }).map(uStavku)
  const izmene = jedan<{ n: number }>(
    db,
    'SELECT COUNT(*) AS n FROM dokument_istorija WHERE dokument_id = :id',
    {
      id
    }
  )
  return {
    ...uRed(r),
    datumPrometa: r.datum_prometa,
    rokPlacanja: r.rok_placanja,
    mestoIzdavanja: r.mesto_izdavanja,
    mestoIsporuke: r.mesto_isporuke,
    napomena: r.napomena,
    stornoRazlog: r.storno_razlog,
    kreirano: r.kreirano,
    kupac: JSON.parse(r.kupac_snimak) as KupacSnimak,
    firma: JSON.parse(r.firma_snimak) as FirmaSnimak,
    stavke,
    brojIzmena: izmene?.n ?? 0
  }
}

/** Broj koji će dobiti sledeći dokument te vrste u toj godini. */
export function sledeciBroj(
  db: Baza,
  tip: TipDokumenta,
  godina: number
): { redni: number; broj: string } {
  const b = brojaci(db, godina).find((x) => x.tip === tip)
  const redni = b?.sledeci ?? 1
  return { redni, broj: formatBrojDokumenta(tip, redni, godina) }
}

/** Isti broj ne sme da se ponovi u istoj godini (npr. dva računa 230/26). */
function proveriSlobodanBroj(
  db: Baza,
  tip: TipDokumenta,
  godina: number,
  redni: number,
  osimId: number | null
): void {
  const zauzet = jedan<DokumentDbRed>(
    db,
    `SELECT * FROM dokumenti
     WHERE tip = :tip AND godina = :godina AND redni_broj = :redni AND id != :osim`,
    { tip, godina, redni, osim: osimId ?? 0 }
  )
  if (zauzet) {
    const kupac = (JSON.parse(zauzet.kupac_snimak) as KupacSnimak).naziv
    throw new Error(
      `${NAZIV_TIPA[tip]} ${zauzet.broj} već postoji (${kupac}, ${formatDatum(zauzet.datum_izdavanja)}). Upišite drugi broj.`
    )
  }
}

/**
 * Novi dokument (bez id) dobija upisan broj ili sledeći slobodan; postojeći (sa id) se menja,
 * a njegova prethodna verzija se upisuje u istoriju. Sve u jednoj transakciji.
 */
export function sacuvajDokument(db: Baza, unos: DokumentUnos): Dokument {
  return uTransakciji(db, () => {
    const kupac = procitajKupca(db, unos.kupacId)
    const kupacSnimak: KupacSnimak = {
      naziv: kupac.naziv,
      adresa: kupac.adresa,
      mesto: kupac.mesto,
      pib: kupac.pib,
      mb: kupac.mb
    }
    const firma = snimakFirme(procitajPodesavanja(db))
    const { redovi, zbir } = obracunDokumenta(unos.stavke)
    const godina = godinaIzDatuma(unos.datumIzdavanja)
    const podaci = {
      datumIzdavanja: unos.datumIzdavanja,
      datumPrometa: unos.datumPrometa,
      rokPlacanja: unos.rokPlacanja,
      mestoIzdavanja: unos.mestoIzdavanja,
      mestoIsporuke: unos.mestoIsporuke,
      kupacId: unos.kupacId,
      kupacSnimak: JSON.stringify(kupacSnimak),
      firmaSnimak: JSON.stringify(firma),
      ukupno: zbir.ukupno,
      napomena: unos.napomena
    }

    let id: number
    if (unos.id) {
      const stari = procitajDokument(db, unos.id)
      const naziv = `${NAZIV_TIPA[stari.tip]} ${stari.broj}`
      if (stari.status === 'STORNIRAN') {
        throw new Error(`${naziv} je ${poRodu(stari.tip, 'storniran')} i ne može da se menja.`)
      }
      if (stari.tip !== unos.tip) throw new Error('Vrsta dokumenta ne može da se menja.')
      if (godina !== stari.godina) {
        throw new Error(
          `Datum mora da ostane u ${stari.godina}. godini, jer broj ${stari.broj} važi za tu godinu.`
        )
      }
      const redni = unos.redniBroj ?? stari.redniBroj
      if (redni !== stari.redniBroj) proveriSlobodanBroj(db, stari.tip, godina, redni, stari.id)
      izvrsi(db, 'INSERT INTO dokument_istorija (dokument_id, podaci) VALUES (:id, :podaci)', {
        id: stari.id,
        podaci: JSON.stringify(stari)
      })
      izvrsi(
        db,
        `UPDATE dokumenti SET redni_broj = :redni, broj = :broj,
           datum_izdavanja = :datumIzdavanja, datum_prometa = :datumPrometa,
           rok_placanja = :rokPlacanja, mesto_izdavanja = :mestoIzdavanja, mesto_isporuke = :mestoIsporuke,
           kupac_id = :kupacId, kupac_snimak = :kupacSnimak, firma_snimak = :firmaSnimak,
           ukupno_para = :ukupno, napomena = :napomena, izmenjeno = datetime('now', 'localtime')
         WHERE id = :id`,
        { ...podaci, id: stari.id, redni, broj: formatBrojDokumenta(stari.tip, redni, godina) }
      )
      izvrsi(db, 'DELETE FROM stavke WHERE dokument_id = :id', { id: stari.id })
      id = stari.id
    } else {
      const redni = unos.redniBroj ?? sledeciBroj(db, unos.tip, godina).redni
      proveriSlobodanBroj(db, unos.tip, godina, redni, null)
      const broj = formatBrojDokumenta(unos.tip, redni, godina)
      id = izvrsi(
        db,
        `INSERT INTO dokumenti (tip, godina, redni_broj, broj, datum_izdavanja, datum_prometa, rok_placanja,
           mesto_izdavanja, mesto_isporuke, kupac_id, kupac_snimak, firma_snimak, ukupno_para, napomena)
         VALUES (:tip, :godina, :redni, :broj, :datumIzdavanja, :datumPrometa, :rokPlacanja,
           :mestoIzdavanja, :mestoIsporuke, :kupacId, :kupacSnimak, :firmaSnimak, :ukupno, :napomena)`,
        { ...podaci, tip: unos.tip, godina, redni, broj }
      ).noviId
    }

    redovi.forEach((s, i) => {
      izvrsi(
        db,
        `INSERT INTO stavke (dokument_id, rb, proizvod_id, sifra, naziv, jm, kolicina, cena_para,
           rabat_procenat, pdv_stopa, iznos_para)
         VALUES (:dokument, :rb, :proizvod, :sifra, :naziv, :jm, :kolicina, :cena, :rabat, :pdv, :iznos)`,
        {
          dokument: id,
          rb: i + 1,
          proizvod: s.proizvodId,
          sifra: s.sifra,
          naziv: s.naziv,
          jm: s.jm,
          kolicina: s.kolicina,
          cena: s.cenaPara,
          rabat: s.rabatProcenat,
          pdv: s.pdvStopa,
          iznos: s.ukupno
        }
      )
    })
    return procitajDokument(db, id)
  })
}

/** Storno: dokument ostaje u evidenciji sa svojim brojem, ali se više ne računa i ne menja. */
export function stornirajDokument(db: Baza, id: number, razlog: string): Dokument {
  const d = procitajDokument(db, id)
  if (d.status === 'STORNIRAN') {
    throw new Error(`${NAZIV_TIPA[d.tip]} ${d.broj} je već ${poRodu(d.tip, 'storniran')}.`)
  }
  izvrsi(
    db,
    `UPDATE dokumenti SET status = 'STORNIRAN', storno_razlog = :razlog, izmenjeno = datetime('now', 'localtime')
     WHERE id = :id`,
    { id, razlog }
  )
  return procitajDokument(db, id)
}

/**
 * Brisanje: dokument nestaje sa spiska i iz prometa. Ceo dokument (sa stavkama i istorijom)
 * ostaje u tabeli obrisani_dokumenti, da može da se vrati ako je obrisan greškom.
 * Ako je bio poslednji, njegov broj ponovo dolazi na red (sledeći broj se računa iz postojećih).
 */
export function obrisiDokument(db: Baza, id: number): Dokument {
  return uTransakciji(db, () => {
    const d = procitajDokument(db, id)
    const istorija = svi<{ podaci: string; zamenjeno: string }>(
      db,
      'SELECT podaci, zamenjeno FROM dokument_istorija WHERE dokument_id = :id ORDER BY id',
      { id }
    ).map((r) => ({ zamenjeno: r.zamenjeno, dokument: JSON.parse(r.podaci) as Dokument }))
    izvrsi(
      db,
      `INSERT INTO obrisani_dokumenti (dokument_id, tip, godina, broj, podaci)
       VALUES (:id, :tip, :godina, :broj, :podaci)`,
      {
        id,
        tip: d.tip,
        godina: d.godina,
        broj: d.broj,
        podaci: JSON.stringify({ dokument: d, istorija })
      }
    )
    izvrsi(db, 'DELETE FROM dokument_istorija WHERE dokument_id = :id', { id })
    izvrsi(db, 'DELETE FROM stavke WHERE dokument_id = :id', { id })
    izvrsi(db, 'DELETE FROM dokumenti WHERE id = :id', { id })
    return d
  })
}

/** Poslednja cena po kojoj je ovaj proizvod prodat ovom kupcu (ili null). */
export function poslednjaCena(db: Baza, kupacId: number, proizvodId: number): number | null {
  const r = jedan<{ c: number }>(
    db,
    `SELECT s.cena_para AS c FROM stavke s JOIN dokumenti d ON d.id = s.dokument_id
     WHERE d.kupac_id = :kupac AND s.proizvod_id = :proizvod AND d.status = 'IZDAT'
     ORDER BY d.datum_izdavanja DESC, d.id DESC, s.rb DESC LIMIT 1`,
    { kupac: kupacId, proizvod: proizvodId }
  )
  return r ? r.c : null
}

export function istorijaDokumenta(db: Baza, id: number): IstorijaRed[] {
  return svi<{ id: number; podaci: string; zamenjeno: string }>(
    db,
    'SELECT id, podaci, zamenjeno FROM dokument_istorija WHERE dokument_id = :id ORDER BY id DESC',
    { id }
  ).map((r) => {
    const p = JSON.parse(r.podaci) as Dokument
    return {
      id: r.id,
      zamenjeno: r.zamenjeno,
      ukupnoPara: p.ukupnoPara,
      kupacNaziv: p.kupac.naziv,
      brojStavki: p.stavke.length,
      datumIzdavanja: p.datumIzdavanja
    }
  })
}
