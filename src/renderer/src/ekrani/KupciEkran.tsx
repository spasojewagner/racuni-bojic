import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Kupac } from '../../../shared/tipovi'
import { zaPretragu } from '../../../shared/dokument'
import { Dugme, GreskaPoruka, Ucitavanje, Znacka, ZaglavljeEkrana } from '../komponente/ui'
import { IkonaArhiva, IkonaIzmeni, IkonaPlus, IkonaPretraga } from '../komponente/Ikone'
import { useObavestenja } from '../komponente/obavestenjaKontekst'
import { KupacDijalog } from './KupacDijalog'

export default function KupciEkran(): React.JSX.Element {
  const obavestenja = useObavestenja()
  const [kupci, setKupci] = useState<Kupac[] | null>(null)
  const [greska, setGreska] = useState<string | null>(null)
  const [pretraga, setPretraga] = useState('')
  const [saArhivom, setSaArhivom] = useState(false)
  const [dijalog, setDijalog] = useState<{ kupac: Kupac | null } | null>(null)

  const ucitaj = useCallback(() => {
    window.api.kupci
      .lista()
      .then(setKupci)
      .catch((e: Error) => setGreska(e.message))
  }, [])
  useEffect(ucitaj, [ucitaj])

  const prikazani = useMemo(() => {
    const u = zaPretragu(pretraga.trim())
    return (kupci ?? []).filter(
      (k) =>
        (saArhivom || k.aktivan) && (!u || zaPretragu(`${k.naziv} ${k.mesto} ${k.pib}`).includes(u))
    )
  }, [kupci, pretraga, saArhivom])

  async function promeniAktivan(k: Kupac): Promise<void> {
    try {
      await window.api.kupci.postaviAktivan(k.id, !k.aktivan)
      obavestenja.uspeh(
        k.aktivan ? `Kupac „${k.naziv}“ je arhiviran.` : `Kupac „${k.naziv}“ je vraćen u spisak.`
      )
      ucitaj()
    } catch (e) {
      obavestenja.greska((e as Error).message)
    }
  }

  const brojArhiviranih = (kupci ?? []).filter((k) => !k.aktivan).length

  return (
    <div>
      <ZaglavljeEkrana
        naslov="Kupci"
        opis="Kupci koje birate na računu. Podaci kupca se upisuju na račun u trenutku čuvanja."
        akcija={
          <Dugme
            varijanta="glavno"
            velicina="veliko"
            ikona={<IkonaPlus />}
            onClick={() => setDijalog({ kupac: null })}
          >
            Novi kupac
          </Dugme>
        }
      />

      <div className="mb-4 flex items-center gap-4">
        <div className="relative max-w-md flex-1">
          <IkonaPretraga className="absolute top-1/2 left-3 -translate-y-1/2 text-siva" />
          <input
            type="search"
            aria-label="Pretraga kupaca"
            placeholder="Pretraži po nazivu, mestu ili PIB-u"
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
      {!kupci && !greska && <Ucitavanje />}

      {kupci && (
        <div className="overflow-hidden rounded-xl border border-linija bg-white">
          {prikazani.length === 0 ? (
            <p className="px-6 py-12 text-center text-siva">
              {pretraga
                ? `Nema kupca koji odgovara pretrazi „${pretraga}“.`
                : 'Još nema kupaca. Kliknite „Novi kupac“ da dodate prvog.'}
            </p>
          ) : (
            <table className="w-full">
              <thead className="bg-mleko text-left text-[0.92rem] text-siva">
                <tr>
                  <th className="px-5 py-3 font-semibold">Naziv</th>
                  <th className="px-5 py-3 font-semibold">Mesto</th>
                  <th className="px-5 py-3 font-semibold">PIB</th>
                  <th className="px-5 py-3 font-semibold">Telefon</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {prikazani.map((k) => (
                  <tr key={k.id} className="border-t border-linija hover:bg-plava-50/50">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        className="text-left font-semibold hover:text-plava-700"
                        onClick={() => setDijalog({ kupac: k })}
                      >
                        {k.naziv}
                      </button>
                      {!k.aktivan && (
                        <span className="ml-2">
                          <Znacka>Arhiviran</Znacka>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">{k.mesto}</td>
                    <td className="broj px-5 py-3">{k.pib}</td>
                    <td className="px-5 py-3">{k.telefon}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Dugme
                          velicina="malo"
                          ikona={<IkonaIzmeni velicina={17} />}
                          onClick={() => setDijalog({ kupac: k })}
                        >
                          Izmeni
                        </Dugme>
                        <Dugme
                          velicina="malo"
                          varijanta="tiho"
                          ikona={<IkonaArhiva velicina={17} />}
                          onClick={() => promeniAktivan(k)}
                        >
                          {k.aktivan ? 'Arhiviraj' : 'Vrati'}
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

      <p className="mt-4 text-[0.92rem] text-siva">
        Kupac se ne briše, nego arhivira: stari računi ostaju tačni, a arhivirani kupac se ne nudi
        na novom računu.
      </p>

      {dijalog && (
        <KupacDijalog
          kupac={dijalog.kupac}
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
