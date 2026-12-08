// Novi račun / otpremnica i izmena postojećeg. Ceo posao je na jednom ekranu:
// kupac → stavke (cena se sama popuni) → ukupno i slovima → Sačuvaj i štampaj.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  Dokument,
  DokumentUnos,
  IstorijaRed,
  Kupac,
  Podesavanja,
  Proizvod,
  TipDokumenta
} from '../../../shared/tipovi'
import {
  danasISO,
  formatDatumVreme,
  formatIznos,
  kolicinaZaUnos,
  obracunStavke,
  procitajCenu,
  procitajKolicinu
} from '../../../shared/novac'
import { iznosSlovima } from '../../../shared/slovima'
import {
  JEDINICE_MERE,
  NAZIV_TIPA,
  formatBrojDokumenta,
  godinaIzDatuma,
  poRodu
} from '../../../shared/dokument'
import { Dugme, GreskaPoruka, Oblast, Polje, Ucitavanje } from '../komponente/ui'
import {
  IkonaCuvanje,
  IkonaNazad,
  IkonaPlus,
  IkonaSat,
  IkonaStampa,
  IkonaZatvori
} from '../komponente/Ikone'
import { Pretraga, type Opcija } from '../komponente/Pretraga'
import { Dijalog } from '../komponente/Dijalog'
import { useObavestenja } from '../komponente/obavestenjaKontekst'
import { KupacDijalog } from './KupacDijalog'

interface RedForme {
  kljuc: number
  proizvodId: number | null
  naziv: string
  jm: string
  kolicina: string
  cena: string
  izvorCene: 'kupac' | 'sifarnik' | null
}

let sledeciKljuc = 1
const noviRed = (): RedForme => ({
  kljuc: sledeciKljuc++,
  proizvodId: null,
  naziv: '',
  jm: 'kg',
  kolicina: '',
  cena: '',
  izvorCene: null
})
const jePrazan = (r: RedForme): boolean => !r.naziv.trim() && !r.kolicina.trim() && !r.cena.trim()

/** Na kraju uvek stoji jedan prazan red, spreman za sledeću stavku. */
function saPraznimRedom(redovi: RedForme[]): RedForme[] {
  const poslednji = redovi.at(-1)
  return poslednji && jePrazan(poslednji) ? redovi : [...redovi, noviRed()]
}

interface Props {
  tip: TipDokumenta
  id?: number
  onGotovo: (d: Dokument) => void
  onNazad: () => void
  postaviNesacuvano: (nesacuvano: boolean) => void
}

export default function DokumentForma({
  tip,
  id,
  onGotovo,
  onNazad,
  postaviNesacuvano
}: Props): React.JSX.Element {
  const obavestenja = useObavestenja()
  const naziv = NAZIV_TIPA[tip]
  const [ucitano, setUcitano] = useState(false)
  const [greskaUcitavanja, setGreskaUcitavanja] = useState<string | null>(null)
  const [dokument, setDokument] = useState<Dokument | null>(null)
  const [kupci, setKupci] = useState<Kupac[]>([])
  const [proizvodi, setProizvodi] = useState<Proizvod[]>([])

  const [kupacId, setKupacId] = useState<number | null>(null)
  const [datumIzdavanja, setDatumIzdavanja] = useState(danasISO())
  const [datumPrometa, setDatumPrometa] = useState(danasISO())
  const [rokPlacanja, setRokPlacanja] = useState('')
  const [mestoIzdavanja, setMestoIzdavanja] = useState('')
  const [mestoIsporuke, setMestoIsporuke] = useState('')
  const [napomena, setNapomena] = useState('')
  const [redovi, setRedovi] = useState<RedForme[]>([noviRed()])

  // redni broj (230 za 230/26): sam se popuni sledećim, a može da se upiše i drugi
  const [redniBroj, setRedniBroj] = useState('')
  const [brojRucno, setBrojRucno] = useState(false)
  const [greskaBroja, setGreskaBroja] = useState<string | null>(null)
  const [greska, setGreska] = useState<string | null>(null)
  const [greskeRedova, setGreskeRedova] = useState<Record<number, string>>({})
  const [greskaKupca, setGreskaKupca] = useState(false)
  const [cuva, setCuva] = useState(false)
  const [kupacDijalog, setKupacDijalog] = useState<{ naziv: string } | null>(null)
  const [istorija, setIstorija] = useState<IstorijaRed[] | null>(null)
  const pocetnoStanje = useRef<string>('')
  const polja = useRef(new Map<string, HTMLInputElement>())
  const kupacPolje = useRef<HTMLInputElement>(null)
  const brojPolje = useRef<HTMLInputElement>(null)

  const samoCitanje = dokument?.status === 'STORNIRAN'

  // Učitavanje: kupci, proizvodi, podešavanja i (za izmenu) sam dokument
  useEffect(() => {
    let aktivno = true
    Promise.all([
      window.api.kupci.lista(),
      window.api.proizvodi.lista(),
      window.api.podesavanja.procitaj(),
      id ? window.api.dokumenti.procitaj(id) : Promise.resolve(null)
    ])
      .then(([k, p, pod, d]: [Kupac[], Proizvod[], Podesavanja, Dokument | null]) => {
        if (!aktivno) return
        setKupci(k)
        setProizvodi(p)
        if (d) {
          setDokument(d)
          setRedniBroj(formatBrojDokumenta(d.tip, d.redniBroj, d.godina).split('/')[0])
          setKupacId(d.kupacId)
          setDatumIzdavanja(d.datumIzdavanja)
          setDatumPrometa(d.datumPrometa)
          setRokPlacanja(d.rokPlacanja ?? '')
          setMestoIzdavanja(d.mestoIzdavanja)
          setMestoIsporuke(d.mestoIsporuke)
          setNapomena(d.napomena)
          setRedovi(
            saPraznimRedom(
              d.stavke.map((s) => ({
                kljuc: sledeciKljuc++,
                proizvodId: s.proizvodId,
                naziv: s.naziv,
                jm: s.jm,
                kolicina: kolicinaZaUnos(s.kolicina),
                cena: formatIznos(s.cenaPara),
                izvorCene: null
              }))
            )
          )
        } else {
          setMestoIzdavanja(pod.mestoIzdavanja)
        }
        setUcitano(true)
      })
      .catch((e: Error) => setGreskaUcitavanja(e.message))
    return () => {
      aktivno = false
    }
  }, [id])

  // Nov dokument: polje „Broj“ se popuni sledećim slobodnim brojem za godinu iz datuma,
  // sve dok ga korisnik sam ne promeni
  const godina = godinaIzDatuma(datumIzdavanja || danasISO())
  useEffect(() => {
    if (id || brojRucno || !datumIzdavanja) return
    window.api.dokumenti
      .sledeciBroj(tip, datumIzdavanja)
      .then((s) => setRedniBroj(s.split('/')[0]))
      .catch(() => setRedniBroj(''))
  }, [id, tip, godina, datumIzdavanja, brojRucno])
  const brojJeIspravan = /^\d{1,6}$/.test(redniBroj) && Number(redniBroj) > 0
  const brojZaPrikaz = brojJeIspravan ? formatBrojDokumenta(tip, Number(redniBroj), godina) : ''
  const oznakaBroja = tip === 'RACUN' ? 'Broj računa' : 'Broj otpremnice'

  const kupac = kupci.find((k) => k.id === kupacId) ?? null
  const opcijeKupaca = useMemo<Opcija[]>(
    () =>
      kupci
        .filter((k) => k.aktivan || k.id === kupacId)
        .map((k) => ({ id: k.id, naslov: k.naziv, opis: k.mesto })),
    [kupci, kupacId]
  )
  const opcijeProizvoda = useMemo<Opcija[]>(
    () =>
      proizvodi
        .filter((p) => p.aktivan)
        .map((p) => ({
          id: p.id,
          naslov: p.naziv,
          opis: `${formatIznos(p.cenaPara)} din/${p.jm}`
        })),
    [proizvodi]
  )

  // Obračun uživo
  const obracun = useMemo(() => {
    let ukupno = 0
    const iznosi = new Map<number, number | null>()
    for (const r of redovi) {
      if (jePrazan(r)) continue
      const k = procitajKolicinu(r.kolicina)
      const c = procitajCenu(r.cena)
      if (k === null || c === null) {
        iznosi.set(r.kljuc, null)
        continue
      }
      const iznos = obracunStavke({ kolicina: k, cenaPara: c }).ukupno
      iznosi.set(r.kljuc, iznos)
      ukupno += iznos
    }
    return { ukupno, iznosi }
  }, [redovi])

  // Praćenje nesačuvanih izmena (da se ne izgubi uneto)
  const stanje = JSON.stringify({
    broj: id || brojRucno ? redniBroj : '',
    kupacId,
    datumIzdavanja,
    datumPrometa,
    rokPlacanja,
    mestoIzdavanja,
    mestoIsporuke,
    napomena,
    r: redovi
      .filter((r) => !jePrazan(r))
      .map((r) => [r.proizvodId, r.naziv, r.jm, r.kolicina, r.cena])
  })
  useEffect(() => {
    if (ucitano && !pocetnoStanje.current) pocetnoStanje.current = stanje
  }, [ucitano, stanje])
  useEffect(() => {
    postaviNesacuvano(ucitano && pocetnoStanje.current !== '' && stanje !== pocetnoStanje.current)
  }, [stanje, ucitano, postaviNesacuvano])

  const fokusiraj = useCallback((kljuc: number, polje: 'p' | 'k' | 'c') => {
    setTimeout(() => polja.current.get(`${kljuc}-${polje}`)?.focus(), 0)
  }, [])

  function azurirajRed(kljuc: number, izmena: Partial<RedForme>): void {
    setRedovi((rs) => saPraznimRedom(rs.map((r) => (r.kljuc === kljuc ? { ...r, ...izmena } : r))))
    setGreskeRedova((g) => {
      if (!g[kljuc]) return g
      const kopija = { ...g }
      delete kopija[kljuc]
      return kopija
    })
  }

  function ukloniRed(kljuc: number): void {
    setRedovi((rs) => saPraznimRedom(rs.filter((r) => r.kljuc !== kljuc)))
  }

  async function izaberiProizvod(kljuc: number, opcija: Opcija): Promise<void> {
    const p = proizvodi.find((x) => x.id === opcija.id)
    if (!p) return
    azurirajRed(kljuc, {
      proizvodId: p.id,
      naziv: p.naziv,
      jm: p.jm,
      cena: formatIznos(p.cenaPara),
      izvorCene: 'sifarnik'
    })
    fokusiraj(kljuc, 'k')
    if (kupacId) {
      try {
        const poslednja = await window.api.dokumenti.poslednjaCena(kupacId, p.id)
        if (poslednja !== null)
          azurirajRed(kljuc, { cena: formatIznos(poslednja), izvorCene: 'kupac' })
      } catch {
        // ostaje cena iz šifarnika
      }
    }
  }

  function izaberiKupca(noviId: number, lista: Kupac[] = kupci): void {
    const novi = lista.find((k) => k.id === noviId)
    const stari = kupac
    setKupacId(noviId)
    setGreskaKupca(false)
    if (novi?.mesto && (!mestoIsporuke.trim() || mestoIsporuke === stari?.mesto))
      setMestoIsporuke(novi.mesto)
    const prvi = redovi[0]
    if (prvi) fokusiraj(prvi.kljuc, 'p')
  }

  function promeniDatumIzdavanja(novi: string): void {
    if (datumPrometa === datumIzdavanja) setDatumPrometa(novi)
    setDatumIzdavanja(novi)
  }

  function proveri(): DokumentUnos | null {
    setGreska(null)
    const nove: Record<number, string> = {}
    const stavke: DokumentUnos['stavke'] = []
    for (const r of redovi) {
      if (jePrazan(r)) continue
      const k = procitajKolicinu(r.kolicina)
      const c = procitajCenu(r.cena)
      if (!r.naziv.trim()) nove[r.kljuc] = 'Izaberite proizvod.'
      else if (k === null || k <= 0) nove[r.kljuc] = 'Upišite količinu veću od nule.'
      else if (c === null || c < 0) nove[r.kljuc] = 'Upišite cenu, npr. 1.200.'
      else
        stavke.push({
          proizvodId: r.proizvodId,
          sifra: proizvodi.find((p) => p.id === r.proizvodId)?.sifra ?? '',
          naziv: r.naziv.trim(),
          jm: r.jm,
          kolicina: k,
          cenaPara: c,
          rabatProcenat: 0,
          pdvStopa: proizvodi.find((p) => p.id === r.proizvodId)?.pdvStopa ?? 0
        })
    }
    setGreskeRedova(nove)
    setGreskaKupca(!kupacId)
    if (!kupacId) {
      setGreska('Izaberite kupca.')
      kupacPolje.current?.focus()
      return null
    }
    if (Object.keys(nove).length) {
      setGreska('Proverite označene stavke.')
      return null
    }
    if (!stavke.length) {
      setGreska('Dodajte bar jednu stavku: izaberite proizvod i upišite količinu.')
      return null
    }
    if (!datumIzdavanja || !datumPrometa) {
      setGreska('Upišite datum izdavanja i datum prometa.')
      return null
    }
    if (!brojJeIspravan) {
      setGreskaBroja('Upišite broj, npr. 231.')
      setGreska(`Upišite ${oznakaBroja.toLowerCase()}.`)
      brojPolje.current?.focus()
      return null
    }
    return {
      id: dokument?.id,
      tip,
      redniBroj: Number(redniBroj),
      kupacId,
      datumIzdavanja,
      datumPrometa,
      rokPlacanja: rokPlacanja || null,
      mestoIzdavanja,
      mestoIsporuke,
      napomena,
      stavke
    }
  }

  async function sacuvaj(posleStampaj: boolean): Promise<void> {
    if (cuva || samoCitanje) return
    const unos = proveri()
    if (!unos) return
    setCuva(true)
    try {
      const d = await window.api.dokumenti.sacuvaj(unos)
      pocetnoStanje.current = ''
      postaviNesacuvano(false)
      obavestenja.uspeh(`${NAZIV_TIPA[d.tip]} ${d.broj} je ${poRodu(d.tip, 'sačuvan')}.`)
      if (posleStampaj) {
        await window.api.stampa.otvori(d.id).catch((e: Error) => obavestenja.greska(e.message))
      }
      onGotovo(d)
    } catch (e) {
      const poruka = (e as Error).message
      setGreska(poruka)
      if (poruka.includes('već postoji')) {
        setGreskaBroja('Ovaj broj je zauzet.')
        brojPolje.current?.focus()
      }
    } finally {
      setCuva(false)
    }
  }

  // Ctrl+S čuva
  const sacuvajRef = useRef(sacuvaj)
  useEffect(() => {
    sacuvajRef.current = sacuvaj
  })
  useEffect(() => {
    const naTaster = (e: KeyboardEvent): void => {
      if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        sacuvajRef.current(false)
      }
    }
    window.addEventListener('keydown', naTaster)
    return () => window.removeEventListener('keydown', naTaster)
  }, [])

  async function prikaziIstoriju(): Promise<void> {
    if (!dokument) return
    try {
      setIstorija(await window.api.dokumenti.istorija(dokument.id))
    } catch (e) {
      obavestenja.greska((e as Error).message)
    }
  }

  if (greskaUcitavanja) return <GreskaPoruka poruka={greskaUcitavanja} />
  if (!ucitano) return <Ucitavanje />

  const naslov = dokument
    ? `${naziv} ${dokument.broj}`
    : tip === 'RACUN'
      ? 'Novi račun'
      : 'Nova otpremnica'

  return (
    <div className="pb-4">
      <button
        type="button"
        onClick={onNazad}
        className="mb-4 inline-flex items-center gap-2 font-semibold text-plava-700 hover:underline"
      >
        <IkonaNazad velicina={18} />
        Nazad na spisak
      </button>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[2rem] font-bold leading-tight tracking-tight">{naslov}</h1>
          <p className="mt-1 text-siva">
            {dokument
              ? samoCitanje
                ? `${poRodu(tip, 'Storniran')}: ${dokument.stornoRazlog}`
                : 'Pri čuvanju izmena prethodna verzija ostaje zapamćena.'
              : brojZaPrikaz && `Dobiće broj ${brojZaPrikaz} kada ga sačuvate.`}
          </p>
        </div>
        {dokument && dokument.brojIzmena > 0 && (
          <Dugme
            velicina="malo"
            varijanta="tiho"
            ikona={<IkonaSat velicina={17} />}
            onClick={prikaziIstoriju}
          >
            {poRodu(tip, 'Izmenjen')} {dokument.brojIzmena}×, poslednji put{' '}
            {formatDatumVreme(dokument.izmenjeno)}
          </Dugme>
        )}
      </div>

      {samoCitanje && (
        <div className="mb-6 rounded-xl border border-crvena/30 bg-crvena/5 px-5 py-4 text-crvena">
          Ovaj dokument je {poRodu(tip, 'storniran')} i ne može da se menja. Može samo da se
          odštampa.
        </div>
      )}

      <fieldset disabled={samoCitanje} className="min-w-0">
        <div className="grid grid-cols-[1.25fr_1fr] gap-6">
          <section className="rounded-xl border border-linija bg-white p-6">
            <h2 className="mb-4 text-[1.2rem] font-bold">Kupac</h2>
            <div className="flex gap-3">
              <div className="flex-1">
                <Pretraga
                  ref={kupacPolje}
                  ariaLabel="Kupac"
                  placeholder="Počnite da kucate ime kupca…"
                  opcije={opcijeKupaca}
                  izabrano={kupac ? { id: kupac.id, naslov: kupac.naziv } : null}
                  onIzbor={(o) => izaberiKupca(o.id)}
                  dodatnaAkcija={{
                    tekst: (u) => `+ Dodaj novog kupca „${u}“`,
                    onClick: (u) => setKupacDijalog({ naziv: u })
                  }}
                  greska={greskaKupca}
                  autoFocus={!dokument}
                  disabled={samoCitanje}
                />
              </div>
              <Dugme
                ikona={<IkonaPlus velicina={18} />}
                onClick={() => setKupacDijalog({ naziv: '' })}
              >
                Novi kupac
              </Dugme>
            </div>
            {kupac ? (
              <div className="mt-4 text-siva">
                {[kupac.adresa, kupac.mesto].filter(Boolean).join(', ') || 'Bez adrese'}
                {kupac.pib && <span className="broj"> · PIB {kupac.pib}</span>}
              </div>
            ) : (
              <p className="mt-4 text-siva">
                Kupca birate sa spiska. Ako ga nema, dodajte ga dugmetom „Novi kupac“.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-linija bg-white p-6">
            <h2 className="mb-4 text-[1.2rem] font-bold">Broj, datum i mesto</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Polje
                ref={brojPolje}
                oznaka={oznakaBroja}
                inputMode="numeric"
                autoComplete="off"
                className="broj"
                value={redniBroj}
                onChange={(e) => {
                  setRedniBroj(e.target.value.replace(/\D/g, '').slice(0, 6))
                  setBrojRucno(true)
                  setGreskaBroja(null)
                }}
                greska={greskaBroja}
                pomoc={
                  brojZaPrikaz
                    ? `Na ${tip === 'RACUN' ? 'računu' : 'otpremnici'} piše: ${brojZaPrikaz}`
                    : undefined
                }
              />
              <Polje
                oznaka="Datum izdavanja"
                type="date"
                value={datumIzdavanja}
                onChange={(e) => promeniDatumIzdavanja(e.target.value)}
              />
              <Polje
                oznaka="Datum prometa"
                type="date"
                value={datumPrometa}
                onChange={(e) => setDatumPrometa(e.target.value)}
              />
              {tip === 'RACUN' ? (
                <Polje
                  oznaka="Rok plaćanja"
                  pomoc="Nije obavezno."
                  type="date"
                  value={rokPlacanja}
                  onChange={(e) => setRokPlacanja(e.target.value)}
                />
              ) : (
                <div />
              )}
              <Polje
                oznaka="Mesto izdavanja"
                value={mestoIzdavanja}
                onChange={(e) => setMestoIzdavanja(e.target.value)}
              />
              <Polje
                oznaka="Mesto isporuke"
                value={mestoIsporuke}
                onChange={(e) => setMestoIsporuke(e.target.value)}
              />
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-xl border border-linija bg-white">
          <div className="flex items-center justify-between px-6 pt-5 pb-3">
            <h2 className="text-[1.2rem] font-bold">Stavke</h2>
            <p className="text-[0.92rem] text-siva">
              Enter prelazi na sledeće polje. Prazan red na dnu je za sledeću stavku.
            </p>
          </div>
          <table className="w-full">
            <thead className="border-y border-linija bg-mleko text-left text-[0.92rem] text-siva">
              <tr>
                <th className="w-12 py-2.5 pl-6 font-semibold">R.br.</th>
                <th className="px-3 py-2.5 font-semibold">Proizvod</th>
                <th className="w-28 px-3 py-2.5 font-semibold">J.m.</th>
                <th className="w-36 px-3 py-2.5 text-right font-semibold">Količina</th>
                <th className="w-44 px-3 py-2.5 text-right font-semibold">Cena (RSD)</th>
                <th className="w-40 px-3 py-2.5 text-right font-semibold">Iznos (RSD)</th>
                <th className="w-14 pr-4" />
              </tr>
            </thead>
            <tbody>
              {redovi.map((r, i) => {
                const prazan = jePrazan(r)
                const poslednji = i === redovi.length - 1
                const iznos = obracun.iznosi.get(r.kljuc)
                const greskaReda = greskeRedova[r.kljuc]
                return (
                  <tr
                    key={r.kljuc}
                    className={`align-top ${greskaReda ? 'bg-crvena/5' : ''} ${i > 0 ? 'border-t border-linija' : ''}`}
                  >
                    <td className="broj py-3 pl-6 pt-5 text-siva">
                      {prazan && poslednji ? '' : `${i + 1}.`}
                    </td>
                    <td className="px-3 py-3">
                      <Pretraga
                        ref={(el) => {
                          if (el) polja.current.set(`${r.kljuc}-p`, el)
                        }}
                        ariaLabel={`Proizvod u redu ${i + 1}`}
                        placeholder={prazan && poslednji ? 'Izaberite proizvod…' : ''}
                        opcije={opcijeProizvoda}
                        izabrano={
                          r.naziv ? { id: r.proizvodId ?? -r.kljuc, naslov: r.naziv } : null
                        }
                        onIzbor={(o) => izaberiProizvod(r.kljuc, o)}
                        onSlobodanTekst={(t) => {
                          azurirajRed(r.kljuc, { proizvodId: null, naziv: t, izvorCene: null })
                          fokusiraj(r.kljuc, 'k')
                        }}
                        greska={!!greskaReda && !r.naziv.trim()}
                        disabled={samoCitanje}
                      />
                      {greskaReda && (
                        <p className="mt-1.5 text-[0.9rem] text-crvena">{greskaReda}</p>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <select
                        aria-label={`Jedinica mere u redu ${i + 1}`}
                        value={r.jm}
                        onChange={(e) => azurirajRed(r.kljuc, { jm: e.target.value })}
                        className="h-11 w-full rounded-lg border border-linija bg-white px-2 focus:border-plava-500 focus:outline-none disabled:bg-mleko"
                      >
                        {[...new Set([...JEDINICE_MERE, r.jm])].map((j) => (
                          <option key={j} value={j}>
                            {j}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        ref={(el) => {
                          if (el) polja.current.set(`${r.kljuc}-k`, el)
                        }}
                        aria-label={`Količina u redu ${i + 1}`}
                        inputMode="decimal"
                        value={r.kolicina}
                        onChange={(e) => azurirajRed(r.kljuc, { kolicina: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            fokusiraj(r.kljuc, 'c')
                          }
                        }}
                        className={`broj h-11 w-full rounded-lg border bg-white px-3 text-right focus:border-plava-500 focus:outline-none focus:ring-3 focus:ring-plava-200 disabled:bg-mleko ${
                          greskaReda &&
                          r.naziv.trim() &&
                          !(Number(procitajKolicinu(r.kolicina)) > 0)
                            ? 'border-crvena'
                            : 'border-linija'
                        }`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        ref={(el) => {
                          if (el) polja.current.set(`${r.kljuc}-c`, el)
                        }}
                        aria-label={`Cena u redu ${i + 1}`}
                        inputMode="decimal"
                        value={r.cena}
                        onChange={(e) =>
                          azurirajRed(r.kljuc, { cena: e.target.value, izvorCene: null })
                        }
                        onBlur={() => {
                          const c = procitajCenu(r.cena)
                          if (c !== null && formatIznos(c) !== r.cena)
                            azurirajRed(r.kljuc, { cena: formatIznos(c) })
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            const sledeci = redovi[i + 1]
                            if (sledeci) fokusiraj(sledeci.kljuc, 'p')
                          }
                        }}
                        className="broj h-11 w-full rounded-lg border border-linija bg-white px-3 text-right focus:border-plava-500 focus:outline-none focus:ring-3 focus:ring-plava-200 disabled:bg-mleko"
                      />
                      {r.izvorCene === 'kupac' && (
                        <p className="mt-1 text-right text-[0.85rem] text-zelena">kao prošli put</p>
                      )}
                      {r.izvorCene === 'sifarnik' && (
                        <p className="mt-1 text-right text-[0.85rem] text-siva">cena iz spiska</p>
                      )}
                    </td>
                    <td className="broj px-3 py-3 pt-5 text-right font-semibold">
                      {prazan
                        ? ''
                        : iznos === null || iznos === undefined
                          ? '—'
                          : formatIznos(iznos)}
                    </td>
                    <td className="pt-3 pr-4 text-right">
                      {!(prazan && poslednji) && !samoCitanje && (
                        <button
                          type="button"
                          aria-label={`Ukloni red ${i + 1}`}
                          title="Ukloni stavku"
                          onClick={() => ukloniRed(r.kljuc)}
                          className="rounded-lg p-2.5 text-siva hover:bg-crvena/8 hover:text-crvena"
                        >
                          <IkonaZatvori velicina={18} />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        <div className="mt-6 grid grid-cols-[1fr_auto] items-start gap-6">
          <Oblast
            oznaka="Napomena na dokumentu (nije obavezno)"
            className="rounded-xl border border-linija bg-white p-6"
            value={napomena}
            onChange={(e) => setNapomena(e.target.value)}
            placeholder="npr. Roba isporučena u ponedeljak"
          />
          <section className="min-w-[24rem] rounded-xl border-2 border-plava-600 bg-white p-6">
            <div className="text-siva">{tip === 'RACUN' ? 'Ukupno za uplatu' : 'Ukupno'}</div>
            <div className="broj mt-1 text-[2.4rem] font-bold leading-none text-plava-700">
              {formatIznos(obracun.ukupno)} <span className="text-[1.2rem] font-semibold">RSD</span>
            </div>
            <div className="mt-3 max-w-[22rem] text-siva">{iznosSlovima(obracun.ukupno)}</div>
          </section>
        </div>
      </fieldset>

      {greska && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-crvena/30 bg-crvena/5 px-5 py-4 text-[1.02rem] text-crvena"
        >
          {greska}
        </div>
      )}

      <div className="sticky bottom-0 z-20 -mx-10 mt-8 flex items-center justify-between border-t border-linija bg-white/95 px-10 py-4 backdrop-blur">
        <Dugme onClick={onNazad}>{samoCitanje ? 'Nazad' : 'Otkaži'}</Dugme>
        <div className="flex gap-3">
          {samoCitanje && dokument ? (
            <Dugme
              varijanta="glavno"
              velicina="veliko"
              ikona={<IkonaStampa />}
              onClick={() => window.api.stampa.otvori(dokument.id)}
            >
              Štampaj
            </Dugme>
          ) : (
            <>
              <Dugme
                velicina="veliko"
                ikona={<IkonaCuvanje />}
                onClick={() => sacuvaj(false)}
                disabled={cuva}
              >
                Sačuvaj
              </Dugme>
              <Dugme
                varijanta="glavno"
                velicina="veliko"
                ikona={<IkonaStampa />}
                onClick={() => sacuvaj(true)}
                disabled={cuva}
              >
                {cuva ? 'Čuvam…' : 'Sačuvaj i štampaj'}
              </Dugme>
            </>
          )}
        </div>
      </div>

      {kupacDijalog && (
        <KupacDijalog
          kupac={null}
          pocetniNaziv={kupacDijalog.naziv}
          onZatvori={() => setKupacDijalog(null)}
          onSacuvano={async (k) => {
            setKupacDijalog(null)
            const lista = await window.api.kupci.lista()
            setKupci(lista)
            izaberiKupca(k.id, lista)
          }}
        />
      )}

      <Dijalog
        naslov="Ranije verzije"
        otvoren={istorija !== null}
        onZatvori={() => setIstorija(null)}
        sirina="max-w-2xl"
      >
        <p className="mb-4 text-siva">
          Pre svake izmene program zapamti kako je dokument izgledao. Najnovije je gore.
        </p>
        <table className="w-full">
          <thead className="text-left text-[0.92rem] text-siva">
            <tr>
              <th className="pb-2 font-semibold">Zamenjeno</th>
              <th className="pb-2 font-semibold">Kupac</th>
              <th className="pb-2 text-right font-semibold">Stavki</th>
              <th className="pb-2 text-right font-semibold">Iznos (RSD)</th>
            </tr>
          </thead>
          <tbody>
            {(istorija ?? []).map((v) => (
              <tr key={v.id} className="border-t border-linija">
                <td className="broj py-2">{formatDatumVreme(v.zamenjeno)}</td>
                <td className="py-2">{v.kupacNaziv}</td>
                <td className="broj py-2 text-right">{v.brojStavki}</td>
                <td className="broj py-2 text-right">{formatIznos(v.ukupnoPara)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Dijalog>
    </div>
  )
}
