import { useCallback, useEffect, useMemo, useState } from 'react'
import type { DokumentRed, TipDokumenta } from '../../../shared/tipovi'
import { formatDatum, formatIznos } from '../../../shared/novac'
import { AKUZATIV_TIPA, NAZIV_TIPA, poRodu, zaPretragu } from '../../../shared/dokument'
import { Dugme, GreskaPoruka, Polje, Ucitavanje, Znacka, ZaglavljeEkrana } from '../komponente/ui'
import {
  IkonaIzmeni,
  IkonaKanta,
  IkonaPlus,
  IkonaPretraga,
  IkonaStampa,
  IkonaStorno
} from '../komponente/Ikone'
import { Dijalog } from '../komponente/Dijalog'
import { useObavestenja } from '../komponente/obavestenjaKontekst'

interface Props {
  tip: TipDokumenta
  onNovi: () => void
  onOtvori: (id: number) => void
  istaknutId?: number | null
}

const MNOZINA: Record<
  TipDokumenta,
  { naslov: string; novi: string; jedan: string; vise: string; mnogo: string }
> = {
  RACUN: { naslov: 'Računi', novi: 'Novi račun', jedan: 'račun', vise: 'računa', mnogo: 'računa' },
  OTPREMNICA: {
    naslov: 'Otpremnice',
    novi: 'Nova otpremnica',
    jedan: 'otpremnica',
    vise: 'otpremnice',
    mnogo: 'otpremnica'
  }
}

function brojSaRecju(n: number, tip: TipDokumenta): string {
  const m = MNOZINA[tip]
  const d2 = n % 100
  const d1 = n % 10
  const rec =
    d2 >= 11 && d2 <= 14 ? m.mnogo : d1 === 1 ? m.jedan : d1 >= 2 && d1 <= 4 ? m.vise : m.mnogo
  return `${n} ${rec}`
}

export default function DokumentiLista({
  tip,
  onNovi,
  onOtvori,
  istaknutId
}: Props): React.JSX.Element {
  const obavestenja = useObavestenja()
  const tekucaGodina = new Date().getFullYear()
  const [godina, setGodina] = useState(tekucaGodina)
  const [godine, setGodine] = useState<number[]>([tekucaGodina])
  const [lista, setLista] = useState<DokumentRed[] | null>(null)
  const [sledeci, setSledeci] = useState('')
  const [greska, setGreska] = useState<string | null>(null)
  const [pretraga, setPretraga] = useState('')
  const [storno, setStorno] = useState<DokumentRed | null>(null)
  const [razlog, setRazlog] = useState('')
  const [stornoGreska, setStornoGreska] = useState<string | null>(null)
  const [brisanje, setBrisanje] = useState<DokumentRed | null>(null)
  // upravo sačuvan dokument je kratko istaknut zelenom bojom
  const [istaknut, setIstaknut] = useState<number | null>(istaknutId ?? null)
  const m = MNOZINA[tip]

  useEffect(() => {
    if (!istaknut) return
    const t = setTimeout(() => setIstaknut(null), 5000)
    return () => clearTimeout(t)
  }, [istaknut])

  const ucitaj = useCallback(() => {
    Promise.all([
      window.api.dokumenti.lista(tip, godina),
      window.api.dokumenti.godine(tip),
      window.api.dokumenti.sledeciBroj(tip, `${tekucaGodina}-01-01`)
    ])
      .then(([l, g, s]) => {
        setGreska(null)
        setLista(l)
        setGodine([...new Set([tekucaGodina, ...g])].sort((a, b) => b - a))
        setSledeci(s)
      })
      .catch((e: Error) => setGreska(e.message))
  }, [tip, godina, tekucaGodina])
  useEffect(ucitaj, [ucitaj])

  const prikazani = useMemo(() => {
    const u = zaPretragu(pretraga.trim())
    return (lista ?? []).filter(
      (d) =>
        !u || zaPretragu(`${d.broj} ${d.kupacNaziv} ${formatDatum(d.datumIzdavanja)}`).includes(u)
    )
  }, [lista, pretraga])

  const izdati = prikazani.filter((d) => d.status === 'IZDAT')
  const ukupno = izdati.reduce((s, d) => s + d.ukupnoPara, 0)

  async function stampaj(id: number): Promise<void> {
    try {
      await window.api.stampa.otvori(id)
    } catch (e) {
      obavestenja.greska((e as Error).message)
    }
  }

  async function potvrdiStorno(): Promise<void> {
    if (!storno) return
    if (!razlog.trim()) {
      setStornoGreska('Upišite zašto stornirate.')
      return
    }
    try {
      await window.api.dokumenti.storniraj(storno.id, razlog)
      obavestenja.uspeh(`${NAZIV_TIPA[tip]} ${storno.broj} je ${poRodu(tip, 'storniran')}.`)
      setStorno(null)
      ucitaj()
    } catch (e) {
      setStornoGreska((e as Error).message)
    }
  }

  async function potvrdiBrisanje(): Promise<void> {
    if (!brisanje) return
    const d = brisanje
    setBrisanje(null)
    try {
      await window.api.dokumenti.obrisi(d.id)
      obavestenja.uspeh(`${NAZIV_TIPA[tip]} ${d.broj} je ${poRodu(tip, 'obrisan')}.`)
    } catch (e) {
      obavestenja.greska((e as Error).message)
    }
    ucitaj()
  }

  return (
    <div>
      <ZaglavljeEkrana
        naslov={m.naslov}
        opis={sledeci && `Sledeći broj: ${sledeci}`}
        akcija={
          <Dugme varijanta="glavno" velicina="veliko" ikona={<IkonaPlus />} onClick={onNovi}>
            {m.novi}
          </Dugme>
        }
      />

      <div className="mb-4 flex items-center gap-4">
        <div className="relative max-w-md flex-1">
          <IkonaPretraga className="absolute top-1/2 left-3 -translate-y-1/2 text-siva" />
          <input
            type="search"
            aria-label="Pretraga"
            placeholder="Pretraži po kupcu, broju ili datumu"
            value={pretraga}
            onChange={(e) => setPretraga(e.target.value)}
            className="h-11 w-full rounded-lg border border-linija bg-white pr-3 pl-10 focus:border-plava-500 focus:outline-none focus:ring-3 focus:ring-plava-200"
          />
        </div>
        <label className="flex items-center gap-2 text-siva">
          Godina
          <select
            value={godina}
            onChange={(e) => setGodina(Number(e.target.value))}
            className="h-11 rounded-lg border border-linija bg-white px-3 text-tinta focus:border-plava-500 focus:outline-none"
          >
            {godine.map((g) => (
              <option key={g} value={g}>
                {g}.
              </option>
            ))}
          </select>
        </label>
      </div>

      {greska && <GreskaPoruka poruka={greska} />}
      {!lista && !greska && <Ucitavanje />}

      {lista && lista.length === 0 && !pretraga && (
        <div className="rounded-xl border border-dashed border-plava-300 bg-white px-8 py-10">
          <h2 className="text-[1.3rem] font-bold">
            {tip === 'RACUN'
              ? 'Još nema računa u ovoj godini'
              : 'Još nema otpremnica u ovoj godini'}
          </h2>
          <ol className="mt-4 max-w-2xl list-decimal space-y-2 pl-6 text-[1.05rem]">
            <li>Kliknite „{m.novi}“ gore desno.</li>
            <li>Izaberite kupca: počnite da kucate ime, pa izaberite sa spiska.</li>
            <li>Izaberite proizvod i upišite količinu. Cena se sama popuni.</li>
            <li>Kliknite „Sačuvaj i štampaj“, pa potpišite i overite pečatom.</li>
          </ol>
          <Dugme
            varijanta="glavno"
            velicina="veliko"
            className="mt-6"
            ikona={<IkonaPlus />}
            onClick={onNovi}
          >
            {m.novi}
          </Dugme>
        </div>
      )}

      {lista && (lista.length > 0 || pretraga) && (
        <>
          <div className="overflow-hidden rounded-xl border border-linija bg-white">
            {prikazani.length === 0 ? (
              <p className="px-6 py-12 text-center text-siva">
                Ništa ne odgovara pretrazi „{pretraga}“.
              </p>
            ) : (
              <table className="w-full">
                <thead className="bg-mleko text-left text-[0.92rem] text-siva">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Broj</th>
                    <th className="px-5 py-3 font-semibold">Datum</th>
                    <th className="px-5 py-3 font-semibold">Kupac</th>
                    <th className="px-5 py-3 text-right font-semibold">Iznos (RSD)</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {prikazani.map((d) => {
                    const storniran = d.status === 'STORNIRAN'
                    return (
                      <tr
                        key={d.id}
                        className={`border-t border-linija ${d.id === istaknut ? 'bg-zelena/8' : 'hover:bg-plava-50/50'} transition-colors duration-700 ${storniran ? 'text-siva' : ''}`}
                      >
                        <td className="px-5 py-3">
                          <button
                            type="button"
                            onClick={() => onOtvori(d.id)}
                            className={`broj font-bold hover:text-plava-700 ${storniran ? 'line-through' : ''}`}
                          >
                            {d.broj}
                          </button>
                        </td>
                        <td className="broj px-5 py-3">{formatDatum(d.datumIzdavanja)}</td>
                        <td className="px-5 py-3">
                          {d.kupacNaziv}
                          {storniran && (
                            <span className="ml-2">
                              <Znacka boja="crvena">{poRodu(tip, 'Storniran')}</Znacka>
                            </span>
                          )}
                          {!storniran && d.izmenjeno && (
                            <span className="ml-2">
                              <Znacka>{poRodu(tip, 'Izmenjen')}</Znacka>
                            </span>
                          )}
                        </td>
                        <td
                          className={`broj px-5 py-3 text-right font-semibold ${storniran ? 'line-through' : ''}`}
                        >
                          {formatIznos(d.ukupnoPara)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            <Dugme
                              velicina="malo"
                              ikona={<IkonaStampa velicina={17} />}
                              onClick={() => stampaj(d.id)}
                            >
                              Štampaj
                            </Dugme>
                            {!storniran && (
                              <>
                                <Dugme
                                  velicina="malo"
                                  ikona={<IkonaIzmeni velicina={17} />}
                                  onClick={() => onOtvori(d.id)}
                                >
                                  Izmeni
                                </Dugme>
                                <Dugme
                                  velicina="malo"
                                  varijanta="tiho"
                                  ikona={<IkonaStorno velicina={17} />}
                                  onClick={() => {
                                    setRazlog('')
                                    setStornoGreska(null)
                                    setStorno(d)
                                  }}
                                >
                                  Storniraj
                                </Dugme>
                              </>
                            )}
                            <Dugme
                              velicina="malo"
                              varijanta="tiho"
                              ikona={<IkonaKanta velicina={17} />}
                              onClick={() => setBrisanje(d)}
                            >
                              Obriši
                            </Dugme>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
          {izdati.length > 0 && (
            <p className="mt-4 text-siva">
              {pretraga ? 'Prikazano' : `U ${godina}. godini`}: {brojSaRecju(izdati.length, tip)},
              ukupno{' '}
              <span className="broj font-semibold text-tinta">{formatIznos(ukupno)} RSD</span> (bez
              storniranih).
            </p>
          )}
        </>
      )}

      <Dijalog
        naslov={storno ? `Storniraj ${AKUZATIV_TIPA[tip]} ${storno.broj}?` : ''}
        otvoren={storno !== null}
        onZatvori={() => setStorno(null)}
        dugmad={
          <>
            <Dugme onClick={() => setStorno(null)}>Odustani</Dugme>
            <Dugme varijanta="opasno" ikona={<IkonaStorno velicina={18} />} onClick={potvrdiStorno}>
              Storniraj
            </Dugme>
          </>
        }
      >
        <p className="mb-4 text-[1.02rem]">
          Storniran dokument ostaje u spisku sa svojim brojem, ali se više ne računa u promet i ne
          može da se menja. Ovo ne može da se vrati.
        </p>
        <p className="mb-4 text-siva">
          Ako samo treba ispraviti grešku, zatvorite ovaj prozor i kliknite „Izmeni“.
        </p>
        <Polje
          oznaka="Razlog storniranja"
          autoFocus
          value={razlog}
          onChange={(e) => {
            setRazlog(e.target.value)
            setStornoGreska(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') potvrdiStorno()
          }}
          greska={stornoGreska}
          placeholder="npr. Kupac je vratio robu"
        />
      </Dijalog>

      <Dijalog
        naslov={brisanje ? `Obriši ${AKUZATIV_TIPA[tip]} ${brisanje.broj}?` : ''}
        otvoren={brisanje !== null}
        onZatvori={() => setBrisanje(null)}
        dugmad={
          <>
            <Dugme onClick={() => setBrisanje(null)}>Odustani</Dugme>
            <Dugme
              varijanta="opasno"
              ikona={<IkonaKanta velicina={18} />}
              onClick={potvrdiBrisanje}
            >
              Obriši
            </Dugme>
          </>
        }
      >
        {brisanje && (
          <>
            <p className="mb-4 text-[1.02rem]">
              {NAZIV_TIPA[tip]} {brisanje.broj} ({brisanje.kupacNaziv},{' '}
              <span className="broj">{formatIznos(brisanje.ukupnoPara)}</span> RSD) nestaje sa
              spiska i iz prometa. Broj {brisanje.broj} postaje slobodan.
            </p>
            {brisanje.status === 'IZDAT' && (
              <p className="text-siva">
                Ako je {m.jedan} već {poRodu(tip, 'predat')} kupcu, bolje{' '}
                {tip === 'RACUN' ? 'ga' : 'je'} stornirajte: ostaje u evidenciji, a ne računa se u
                promet.
              </p>
            )}
          </>
        )}
      </Dijalog>
    </div>
  )
}
