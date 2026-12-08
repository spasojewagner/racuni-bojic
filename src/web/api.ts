// window.api za demo u browseru: isti pozivi i iste Zod provere kao src/main/ipc.ts,
// samo direktno nad bazom u browseru. Štampa ide preko browsera, nema foldera na disku.
import { z } from 'zod'
import type { Api } from '../shared/tipovi'
import {
  BrojacSema,
  Datum,
  DokumentUnosSema,
  Godina,
  Id,
  KupacUnosSema,
  PodesavanjaSema,
  ProizvodUnosSema,
  StornoSema,
  TipSema,
  porukaGreske
} from '../shared/seme'
import { godinaIzDatuma } from '../shared/dokument'
import type { Baza } from '../main/db/baza'
import { listaKupaca, postaviAktivanKupac, sacuvajKupca } from '../main/repo/kupci'
import { listaProizvoda, postaviAktivanProizvod, sacuvajProizvod } from '../main/repo/proizvodi'
import {
  godineDokumenata,
  istorijaDokumenta,
  listaDokumenata,
  obrisiDokument,
  poslednjaCena,
  procitajDokument,
  sacuvajDokument,
  sledeciBroj,
  stornirajDokument
} from '../main/repo/dokumenti'
import {
  brojaci,
  postaviBrojac,
  procitajPodesavanja,
  sacuvajPodesavanja
} from '../main/repo/podesavanja'
import type { Database } from './sqlite'

const nemaDiska = (): never => {
  throw new Error('U demu u browseru nema foldera na disku.')
}

export function napraviApi(baza: Database): Api {
  const db = baza as unknown as Baza
  // isto kao ipc.ts: greška postaje poruka na srpskom, a posle svake izmene baza se čuva
  const p =
    <A extends unknown[], R>(f: (...a: A) => R) =>
    async (...a: A): Promise<Awaited<R>> => {
      try {
        const r = await f(...a)
        baza.sacuvaj()
        return r
      } catch (g) {
        throw new Error(porukaGreske(g))
      }
    }

  return {
    kupci: {
      lista: p(() => listaKupaca(db)),
      sacuvaj: p((u) => sacuvajKupca(db, KupacUnosSema.parse(u))),
      postaviAktivan: p((id, a) => postaviAktivanKupac(db, Id.parse(id), z.boolean().parse(a)))
    },
    proizvodi: {
      lista: p(() => listaProizvoda(db)),
      sacuvaj: p((u) => sacuvajProizvod(db, ProizvodUnosSema.parse(u))),
      postaviAktivan: p((id, a) => postaviAktivanProizvod(db, Id.parse(id), z.boolean().parse(a)))
    },
    dokumenti: {
      lista: p((tip, godina) => listaDokumenata(db, TipSema.parse(tip), Godina.parse(godina))),
      godine: p((tip) => godineDokumenata(db, TipSema.parse(tip))),
      procitaj: p((id) => procitajDokument(db, Id.parse(id))),
      sledeciBroj: p(
        (tip, datum) => sledeciBroj(db, TipSema.parse(tip), godinaIzDatuma(Datum.parse(datum))).broj
      ),
      sacuvaj: p((u) => sacuvajDokument(db, DokumentUnosSema.parse(u))),
      storniraj: p((id, razlog) => {
        const s = StornoSema.parse({ id, razlog })
        return stornirajDokument(db, s.id, s.razlog)
      }),
      obrisi: p((id) => obrisiDokument(db, Id.parse(id))),
      poslednjaCena: p((k, pr) => poslednjaCena(db, Id.parse(k), Id.parse(pr))),
      istorija: p((id) => istorijaDokumenta(db, Id.parse(id)))
    },
    podesavanja: {
      procitaj: p(() => procitajPodesavanja(db)),
      sacuvaj: p((u) => sacuvajPodesavanja(db, PodesavanjaSema.parse(u))),
      brojaci: p((g) => brojaci(db, Godina.parse(g))),
      postaviBrojac: p((tip, godina, sledeci) => {
        const b = BrojacSema.parse({ tip, godina, sledeci })
        postaviBrojac(db, b.tip, b.godina, b.sledeci)
        return brojaci(db, b.godina)
      })
    },
    stampa: {
      otvori: p((id) => {
        window.open(`${location.pathname}#/stampa/${Id.parse(id)}`, '_blank')
      }),
      stampaj: p(() => window.print()),
      sacuvajPdf: p((): string => {
        throw new Error('U demu PDF pravite dugmetom „Štampaj“ → „Sačuvaj kao PDF“.')
      }),
      otvoriFolder: p(nemaDiska),
      otvoriFajl: p(nemaDiska)
    },
    backup: {
      info: p(() => ({
        folder: 'U demu se podaci čuvaju samo u ovom browseru.',
        poslednji: null,
        dodatniFolder: ''
      })),
      napravi: p(nemaDiska),
      otvoriFolder: p(nemaDiska),
      izaberiDodatniFolder: p(nemaDiska),
      ukloniDodatniFolder: p(() => undefined)
    }
  }
}
