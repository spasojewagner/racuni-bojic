import { useCallback, useEffect, useState } from 'react'
import type { BackupInfo, Brojac, Podesavanja, TipDokumenta } from '../../../shared/tipovi'
import { formatBrojDokumenta } from '../../../shared/dokument'
import { formatDatumVreme } from '../../../shared/novac'
import { upozorenjeMb, upozorenjePib, upozorenjeTekuciRacun } from '../../../shared/validacija'
import {
  Dugme,
  GreskaPoruka,
  Izbor,
  Kartica,
  Polje,
  Ucitavanje,
  ZaglavljeEkrana
} from '../komponente/ui'
import { IkonaCuvanje, IkonaFolder } from '../komponente/Ikone'
import { useObavestenja } from '../komponente/obavestenjaKontekst'

const NAZIV_BROJACA: Record<TipDokumenta, string> = {
  RACUN: 'Sledeći broj računa',
  OTPREMNICA: 'Sledeći broj otpremnice'
}

export default function PodesavanjaEkran({
  onSacuvano
}: {
  onSacuvano: () => void
}): React.JSX.Element {
  const obavestenja = useObavestenja()
  const godina = new Date().getFullYear()
  const [p, setP] = useState<Podesavanja | null>(null)
  const [brojaci, setBrojaci] = useState<Brojac[]>([])
  const [brojTekst, setBrojTekst] = useState<Record<string, string>>({})
  const [backup, setBackup] = useState<BackupInfo | null>(null)
  const [greska, setGreska] = useState<string | null>(null)
  const [cuva, setCuva] = useState(false)

  const ucitaj = useCallback(() => {
    Promise.all([
      window.api.podesavanja.procitaj(),
      window.api.podesavanja.brojaci(godina),
      window.api.backup.info()
    ])
      .then(([pod, b, info]) => {
        setP(pod)
        setBrojaci(b)
        setBrojTekst(Object.fromEntries(b.map((x) => [x.tip, String(x.sledeci)])))
        setBackup(info)
      })
      .catch((e: Error) => setGreska(e.message))
  }, [godina])
  useEffect(ucitaj, [ucitaj])

  if (greska) return <GreskaPoruka poruka={greska} />
  if (!p) return <Ucitavanje />

  const postavi = (polje: keyof Podesavanja) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setP((s) => (s ? { ...s, [polje]: e.target.value } : s))

  async function sacuvaj(): Promise<void> {
    if (!p) return
    if (!p.naziv.trim()) {
      obavestenja.greska('Upišite naziv gazdinstva.')
      return
    }
    setCuva(true)
    try {
      setP(await window.api.podesavanja.sacuvaj(p))
      obavestenja.uspeh('Podešavanja su sačuvana. Važe za nove račune i za račune koje izmenite.')
      onSacuvano()
    } catch (e) {
      obavestenja.greska((e as Error).message)
    } finally {
      setCuva(false)
    }
  }

  async function sacuvajBroj(tip: TipDokumenta): Promise<void> {
    const n = Number(brojTekst[tip])
    if (!Number.isInteger(n) || n < 1) {
      obavestenja.greska('Upišite ceo broj, npr. 229.')
      return
    }
    try {
      const b = await window.api.podesavanja.postaviBrojac(tip, godina, n)
      setBrojaci(b)
      obavestenja.uspeh(`Sledeći broj je ${formatBrojDokumenta(tip, n, godina)}.`)
    } catch (e) {
      obavestenja.greska((e as Error).message)
    }
  }

  async function napraviKopiju(): Promise<void> {
    try {
      await window.api.backup.napravi()
      setBackup(await window.api.backup.info())
      obavestenja.uspeh('Rezervna kopija je napravljena.')
    } catch (e) {
      obavestenja.greska((e as Error).message)
    }
  }

  async function izaberiDodatni(): Promise<void> {
    try {
      const folder = await window.api.backup.izaberiDodatniFolder()
      if (folder) {
        setBackup(await window.api.backup.info())
        setP((s) => (s ? { ...s, dodatniBackupFolder: folder } : s))
        obavestenja.uspeh('Od sada se kopija pravi i u izabranom folderu.')
      }
    } catch (e) {
      obavestenja.greska((e as Error).message)
    }
  }

  async function ukloniDodatni(): Promise<void> {
    await window.api.backup.ukloniDodatniFolder()
    setBackup(await window.api.backup.info())
    setP((s) => (s ? { ...s, dodatniBackupFolder: '' } : s))
  }

  const greskaAkcije = (e: Error): void => obavestenja.greska(e.message)

  return (
    <div className="space-y-6 pb-4">
      <ZaglavljeEkrana
        naslov="Podešavanja"
        opis="Ovo se podešava jednom. Promene važe za nove račune."
      />

      <Kartica naslov="Podaci gazdinstva" opis="Ovo piše u zaglavlju svakog računa i otpremnice.">
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          <Polje oznaka="Naziv" value={p.naziv} onChange={postavi('naziv')} />
          <Polje
            oznaka="Opis ispod naziva (nije obavezno)"
            value={p.opis}
            onChange={postavi('opis')}
            pomoc="Prazno: ispod naziva ne piše ništa."
          />
          <Polje
            oznaka="Adresa"
            value={p.adresa}
            onChange={postavi('adresa')}
            placeholder="ulica i broj"
          />
          <Polje oznaka="Mesto" value={p.mesto} onChange={postavi('mesto')} />
          <Polje
            oznaka="BPG (broj poljoprivrednog gazdinstva)"
            inputMode="numeric"
            value={p.bpg}
            onChange={postavi('bpg')}
          />
          <Polje
            oznaka="Tekući račun"
            value={p.tekuciRacun}
            onChange={postavi('tekuciRacun')}
            upozorenje={upozorenjeTekuciRacun(p.tekuciRacun)}
            placeholder="160-123456-54"
          />
          <Polje
            oznaka="PIB (ako postoji)"
            inputMode="numeric"
            value={p.pib}
            onChange={postavi('pib')}
            upozorenje={upozorenjePib(p.pib)}
          />
          <Polje
            oznaka="Matični broj (ako postoji)"
            inputMode="numeric"
            value={p.mb}
            onChange={postavi('mb')}
            upozorenje={upozorenjeMb(p.mb)}
          />
          <Polje oznaka="Telefon" value={p.telefon} onChange={postavi('telefon')} />
          <Polje oznaka="E-mail" type="email" value={p.email} onChange={postavi('email')} />
          <Polje
            oznaka="Ime uz „Račun izdao“ (nije obavezno)"
            value={p.izdao}
            onChange={postavi('izdao')}
            pomoc="Ako ostane prazno, ime se piše rukom pri potpisu."
          />
        </div>
      </Kartica>

      <Kartica naslov="Račun" opis="Tekst i štampa.">
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          <Polje
            oznaka="Napomena na dnu računa"
            className="col-span-2"
            value={p.napomenaPdv}
            onChange={postavi('napomenaPdv')}
            pomoc="Tačnu rečenicu o PDV-u neka potvrdi knjigovođa."
          />
          <Polje
            oznaka="Mesto izdavanja (predlaže se na novom računu)"
            value={p.mestoIzdavanja}
            onChange={postavi('mestoIzdavanja')}
          />
          <Izbor
            oznaka="Koliko primeraka se štampa"
            value={p.brojPrimeraka}
            onChange={(e) => setP({ ...p, brojPrimeraka: Number(e.target.value) })}
          >
            <option value={1}>1 — samo original</option>
            <option value={2}>2 — original i kopija</option>
            <option value={3}>3 — original i dve kopije</option>
          </Izbor>
        </div>
        <div className="mt-6 flex justify-end">
          <Dugme
            varijanta="glavno"
            velicina="veliko"
            ikona={<IkonaCuvanje />}
            onClick={sacuvaj}
            disabled={cuva}
          >
            {cuva ? 'Čuvam…' : 'Sačuvaj podešavanja'}
          </Dugme>
        </div>
      </Kartica>

      <Kartica
        naslov={`Brojevi dokumenata za ${godina}. godinu`}
        opis="Program sam dodeljuje brojeve. Ovde menjate samo ako nastavljate papirni blok."
      >
        <div className="grid grid-cols-2 gap-5">
          {brojaci.map((b) => (
            <div key={b.tip} className="flex items-end gap-3">
              <Polje
                oznaka={NAZIV_BROJACA[b.tip]}
                className="flex-1"
                inputMode="numeric"
                value={brojTekst[b.tip] ?? ''}
                onChange={(e) => setBrojTekst((s) => ({ ...s, [b.tip]: e.target.value }))}
                pomoc={
                  b.poslednjiIzdat
                    ? `Poslednji izdat: ${formatBrojDokumenta(b.tip, b.poslednjiIzdat, godina)}`
                    : `Sledeći će biti ${formatBrojDokumenta(b.tip, b.sledeci, godina)}`
                }
              />
              <Dugme className="mb-7" onClick={() => sacuvajBroj(b.tip)}>
                Sačuvaj broj
              </Dugme>
            </div>
          ))}
        </div>
      </Kartica>

      <Kartica
        naslov="Rezervne kopije"
        opis="Program sam pravi kopiju svih podataka pri svakom zatvaranju i jednom dnevno. Čuva poslednjih 30."
      >
        {backup && (
          <div className="space-y-5">
            <div className="grid grid-cols-[12rem_1fr] gap-y-2">
              <span className="text-siva">Folder</span>
              <span className="break-all">{backup.folder}</span>
              <span className="text-siva">Poslednja kopija</span>
              <span>{backup.poslednji ? formatDatumVreme(backup.poslednji) : 'još nema'}</span>
            </div>
            <div className="flex flex-wrap gap-3">
              <Dugme varijanta="glavno" onClick={napraviKopiju}>
                Napravi kopiju sada
              </Dugme>
              <Dugme
                ikona={<IkonaFolder velicina={18} />}
                onClick={() => window.api.backup.otvoriFolder().catch(greskaAkcije)}
              >
                Otvori folder sa kopijama
              </Dugme>
            </div>
            <div className="rounded-lg border border-linija bg-mleko/60 p-4">
              <div className="font-semibold">Dodatna kopija van računara</div>
              <p className="mt-1 text-siva">
                Ako se računar pokvari, kopija na USB-u ili u OneDrive/Google Drive folderu čuva sve
                račune.
              </p>
              <p className="mt-3 break-all">
                {backup.dodatniFolder ? `Folder: ${backup.dodatniFolder}` : 'Nije podešeno.'}
              </p>
              <div className="mt-3 flex gap-3">
                <Dugme onClick={izaberiDodatni}>
                  {backup.dodatniFolder ? 'Promeni folder' : 'Izaberi folder'}
                </Dugme>
                {backup.dodatniFolder && (
                  <Dugme varijanta="tiho" onClick={ukloniDodatni}>
                    Isključi
                  </Dugme>
                )}
              </div>
            </div>
          </div>
        )}
      </Kartica>

      <Kartica
        naslov="PDF arhiva"
        opis="Svaki dokument koji otvorite za štampu sačuva se i kao PDF, spreman za slanje mejlom."
      >
        <Dugme
          ikona={<IkonaFolder velicina={18} />}
          onClick={() => window.api.stampa.otvoriFolder().catch(greskaAkcije)}
        >
          Otvori folder sa PDF dokumentima
        </Dugme>
      </Kartica>
    </div>
  )
}
