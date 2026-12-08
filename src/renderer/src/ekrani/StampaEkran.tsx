// Prozor „Pregled za štampu“: pokazuje dokument tačno kako izlazi na papiru.
// Pri otvaranju sam snima PDF u arhivu (samo original), a dugme „Štampaj“ otvara štampač.
import { useEffect, useRef, useState } from 'react'
import type { Dokument, Podesavanja } from '../../../shared/tipovi'
import { NAZIV_TIPA } from '../../../shared/dokument'
import { DokumentZaStampu } from '../stampa/DokumentZaStampu'
import { primerciZaStampu } from '../stampa/primerci'
import { Dugme } from '../komponente/ui'
import { IkonaFolder, IkonaStampa, IkonaZatvori } from '../komponente/Ikone'

const sacekajIscrtavanje = (): Promise<void> =>
  new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))

export default function StampaEkran({ id }: { id: number }): React.JSX.Element {
  const [dokument, setDokument] = useState<Dokument | null>(null)
  const [podesavanja, setPodesavanja] = useState<Podesavanja | null>(null)
  const [samoOriginal, setSamoOriginal] = useState(true)
  const [pdf, setPdf] = useState<string | null>(null)
  const [greska, setGreska] = useState<string | null>(null)
  const [stampa, setStampa] = useState(false)
  const pdfZapocet = useRef(false)

  useEffect(() => {
    document.body.classList.add('stampa-telo')
    Promise.all([window.api.dokumenti.procitaj(id), window.api.podesavanja.procitaj()])
      .then(([d, p]) => {
        setDokument(d)
        setPodesavanja(p)
        document.title = `${NAZIV_TIPA[d.tip]} ${d.broj} — pregled za štampu`
      })
      .catch((e: Error) => setGreska(e.message))
  }, [id])

  // Automatski PDF u arhivu, posle učitavanja fontova i loga.
  useEffect(() => {
    if (!dokument || pdfZapocet.current) return
    pdfZapocet.current = true
    ;(async () => {
      try {
        await document.fonts.ready
        await Promise.all(
          Array.from(document.images).map((img) => img.decode().catch(() => undefined))
        )
        await sacekajIscrtavanje()
        setPdf(await window.api.stampa.sacuvajPdf(id))
      } catch (e) {
        setGreska((e as Error).message)
      } finally {
        setSamoOriginal(false)
      }
    })()
  }, [dokument, id])

  async function stampaj(): Promise<void> {
    setStampa(true)
    try {
      await window.api.stampa.stampaj()
    } catch (e) {
      setGreska((e as Error).message)
    } finally {
      setStampa(false)
    }
  }

  if (greska && !dokument) {
    return <p className="p-10 text-center text-crvena">{greska}</p>
  }
  if (!dokument || !podesavanja)
    return <p className="p-10 text-center text-siva">Pripremam dokument…</p>

  const primerci = primerciZaStampu(podesavanja.brojPrimeraka)

  return (
    <>
      <div className="ne-stampaj sticky top-0 z-10 border-b border-linija bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-4 px-2 py-3">
          <div>
            <div className="text-[1.15rem] font-bold">
              {NAZIV_TIPA[dokument.tip]} {dokument.broj}
            </div>
            <div className="text-[0.92rem] text-siva">
              {greska ? (
                <span className="text-crvena">{greska}</span>
              ) : pdf ? (
                'PDF je sačuvan u arhivu.'
              ) : (
                'Čuvam PDF u arhivu…'
              )}
              {primerci.length === 2 && ' Štampaju se 2 primerka: original i kopija.'}
              {primerci.length === 3 && ' Štampaju se 3 primerka: original i dve kopije.'}
            </div>
          </div>
          <div className="flex gap-2">
            <Dugme onClick={() => window.close()} ikona={<IkonaZatvori velicina={18} />}>
              Zatvori
            </Dugme>
            {pdf && (
              <Dugme
                onClick={() =>
                  window.api.stampa.otvoriFajl(pdf).catch((e: Error) => setGreska(e.message))
                }
                ikona={<IkonaFolder velicina={18} />}
              >
                Otvori PDF
              </Dugme>
            )}
            <Dugme
              varijanta="glavno"
              onClick={stampaj}
              disabled={stampa || samoOriginal}
              ikona={<IkonaStampa velicina={18} />}
            >
              {stampa ? 'Šaljem štampaču…' : 'Štampaj'}
            </Dugme>
          </div>
        </div>
      </div>
      <DokumentZaStampu dokument={dokument} primerci={primerci} samoOriginal={samoOriginal} />
    </>
  )
}
