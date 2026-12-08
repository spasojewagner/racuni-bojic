import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Proizvod } from '../../../shared/tipovi'
import { formatIznos } from '../../../shared/novac'
import { zaPretragu } from '../../../shared/dokument'
import { Dugme, GreskaPoruka, Ucitavanje, Znacka, ZaglavljeEkrana } from '../komponente/ui'
import { IkonaArhiva, IkonaIzmeni, IkonaPlus, IkonaPretraga } from '../komponente/Ikone'
import { useObavestenja } from '../komponente/obavestenjaKontekst'
import { ProizvodDijalog } from './ProizvodDijalog'

export default function ProizvodiEkran(): React.JSX.Element {
  const obavestenja = useObavestenja()
  const [proizvodi, setProizvodi] = useState<Proizvod[] | null>(null)
  const [greska, setGreska] = useState<string | null>(null)
  const [pretraga, setPretraga] = useState('')
  const [saArhivom, setSaArhivom] = useState(false)
  const [dijalog, setDijalog] = useState<{ proizvod: Proizvod | null } | null>(null)

  const ucitaj = useCallback(() => {
    window.api.proizvodi
      .lista()
      .then(setProizvodi)
      .catch((e: Error) => setGreska(e.message))
  }, [])
  useEffect(ucitaj, [ucitaj])

  const prikazani = useMemo(() => {
    const u = zaPretragu(pretraga.trim())
    return (proizvodi ?? []).filter(
      (p) => (saArhivom || p.aktivan) && (!u || zaPretragu(p.naziv).includes(u))
    )
  }, [proizvodi, pretraga, saArhivom])

  async function promeniAktivan(p: Proizvod): Promise<void> {
    try {
      await window.api.proizvodi.postaviAktivan(p.id, !p.aktivan)
      obavestenja.uspeh(
        p.aktivan
          ? `Proizvod „${p.naziv}“ je arhiviran.`
          : `Proizvod „${p.naziv}“ je vraćen u spisak.`
      )
      ucitaj()
    } catch (e) {
      obavestenja.greska((e as Error).message)
    }
  }

  const brojArhiviranih = (proizvodi ?? []).filter((p) => !p.aktivan).length

  return (
    <div>
      <ZaglavljeEkrana
        naslov="Proizvodi"
        opis="Cena odavde se predlaže na računu. Ako je kupac već kupovao, predlaže se njegova poslednja cena."
        akcija={
          <Dugme
            varijanta="glavno"
            velicina="veliko"
            ikona={<IkonaPlus />}
            onClick={() => setDijalog({ proizvod: null })}
          >
            Novi proizvod
          </Dugme>
        }
      />

      <div className="mb-4 flex items-center gap-4">
        <div className="relative max-w-md flex-1">
          <IkonaPretraga className="absolute top-1/2 left-3 -translate-y-1/2 text-siva" />
          <input
            type="search"
            aria-label="Pretraga proizvoda"
            placeholder="Pretraži po nazivu"
            value={pretraga}
            onChange={(e) => setPretraga(e.target.value)}
            className="h-11 w-full rounded-lg border border-linija bg-white pr-3 pl-10 focus:border-plava-500 focus:outline-none focus:ring-3 focus:ring-plava-200"
          />
        </div>
        {brojArhiviranih > 0 && (
          <label className="flex cursor-pointer items-center gap-2 text-siva">
            <input
              type="checkbox"
              className="size-4 accent-plava-600"
              checked={saArhivom}
              onChange={(e) => setSaArhivom(e.target.checked)}
            />
            Prikaži i arhivirane ({brojArhiviranih})
          </label>
        )}
      </div>

      {greska && <GreskaPoruka poruka={greska} />}
      {!proizvodi && !greska && <Ucitavanje />}

      {proizvodi && (
        <div className="overflow-hidden rounded-xl border border-linija bg-white">
          {prikazani.length === 0 ? (
            <p className="px-6 py-12 text-center text-siva">
              {pretraga
                ? `Nema proizvoda koji odgovara pretrazi „${pretraga}“.`
                : 'Još nema proizvoda. Kliknite „Novi proizvod“.'}
            </p>
          ) : (
            <table className="w-full">
              <thead className="bg-mleko text-left text-[0.92rem] text-siva">
                <tr>
                  <th className="px-5 py-3 font-semibold">Naziv</th>
                  <th className="px-5 py-3 font-semibold">Jedinica mere</th>
                  <th className="px-5 py-3 text-right font-semibold">Cena (RSD)</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {prikazani.map((p) => (
                  <tr key={p.id} className="border-t border-linija hover:bg-plava-50/50">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        className="text-left font-semibold hover:text-plava-700"
                        onClick={() => setDijalog({ proizvod: p })}
                      >
                        {p.naziv}
                      </button>
                      {!p.aktivan && (
                        <span className="ml-2">
                          <Znacka>Arhiviran</Znacka>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">{p.jm}</td>
                    <td className="broj px-5 py-3 text-right">{formatIznos(p.cenaPara)}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Dugme
                          velicina="malo"
                          ikona={<IkonaIzmeni velicina={17} />}
                          onClick={() => setDijalog({ proizvod: p })}
                        >
                          Izmeni
                        </Dugme>
                        <Dugme
                          velicina="malo"
                          varijanta="tiho"
                          ikona={<IkonaArhiva velicina={17} />}
                          onClick={() => promeniAktivan(p)}
                        >
                          {p.aktivan ? 'Arhiviraj' : 'Vrati'}
                        </Dugme>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {dijalog && (
        <ProizvodDijalog
          proizvod={dijalog.proizvod}
          onZatvori={() => setDijalog(null)}
          onSacuvano={() => {
            setDijalog(null)
            ucitaj()
          }}
        />
      )}
    </div>
  )
}
