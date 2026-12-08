import { useState } from 'react'
import type { Kupac, KupacUnos } from '../../../shared/tipovi'
import { upozorenjeMb, upozorenjePib } from '../../../shared/validacija'
import { Dijalog } from '../komponente/Dijalog'
import { Dugme, Oblast, Polje } from '../komponente/ui'
import { useObavestenja } from '../komponente/obavestenjaKontekst'

const PRAZAN: KupacUnos = {
  naziv: '',
  adresa: '',
  mesto: '',
  pib: '',
  mb: '',
  telefon: '',
  email: '',
  napomena: ''
}

interface Props {
  kupac: Kupac | null
  pocetniNaziv?: string
  onZatvori: () => void
  onSacuvano: (k: Kupac) => void
}

/** Unos i izmena kupca. Obavezan je samo naziv; PIB i MB se proveravaju dok kucate. */
export function KupacDijalog({
  kupac,
  pocetniNaziv = '',
  onZatvori,
  onSacuvano
}: Props): React.JSX.Element {
  const obavestenja = useObavestenja()
  const [k, setK] = useState<KupacUnos>(kupac ? { ...kupac } : { ...PRAZAN, naziv: pocetniNaziv })
  const [greska, setGreska] = useState<string | null>(null)
  const [cuva, setCuva] = useState(false)

  const postavi =
    (polje: keyof KupacUnos) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setK((s) => ({ ...s, [polje]: e.target.value }))

  async function sacuvaj(e?: React.FormEvent): Promise<void> {
    e?.preventDefault()
    if (!k.naziv.trim()) {
      setGreska('Upišite naziv kupca.')
      return
    }
    setCuva(true)
    try {
      const sacuvan = await window.api.kupci.sacuvaj({ ...k, id: kupac?.id })
      obavestenja.uspeh(
        kupac ? `Kupac „${sacuvan.naziv}“ je izmenjen.` : `Kupac „${sacuvan.naziv}“ je dodat.`
      )
      onSacuvano(sacuvan)
    } catch (err) {
      setGreska((err as Error).message)
    } finally {
      setCuva(false)
    }
  }

  return (
    <Dijalog
      naslov={kupac ? 'Izmena kupca' : 'Novi kupac'}
      otvoren
      onZatvori={onZatvori}
      sirina="max-w-2xl"
      dugmad={
        <>
          <Dugme onClick={onZatvori}>Otkaži</Dugme>
          <Dugme varijanta="glavno" onClick={() => sacuvaj()} disabled={cuva}>
            {cuva ? 'Čuvam…' : 'Sačuvaj kupca'}
          </Dugme>
        </>
      }
    >
      <form onSubmit={sacuvaj} className="grid grid-cols-2 gap-x-5 gap-y-4">
        <Polje
          oznaka="Naziv kupca"
          className="col-span-2"
          autoFocus
          value={k.naziv}
          onChange={(e) => {
            setGreska(null)
            postavi('naziv')(e)
          }}
          greska={greska && !k.naziv.trim() ? greska : null}
          placeholder="npr. SZR „Primer“"
        />
        <Polje
          oznaka="Adresa"
          value={k.adresa}
          onChange={postavi('adresa')}
          placeholder="ulica i broj"
        />
        <Polje
          oznaka="Mesto"
          value={k.mesto}
          onChange={postavi('mesto')}
          placeholder="npr. Požega"
        />
        <Polje
          oznaka="PIB (nije obavezno)"
          inputMode="numeric"
          value={k.pib}
          onChange={postavi('pib')}
          upozorenje={upozorenjePib(k.pib)}
        />
        <Polje
          oznaka="Matični broj (nije obavezno)"
          inputMode="numeric"
          value={k.mb}
          onChange={postavi('mb')}
          upozorenje={upozorenjeMb(k.mb)}
        />
        <Polje oznaka="Telefon" value={k.telefon} onChange={postavi('telefon')} />
        <Polje oznaka="E-mail" type="email" value={k.email} onChange={postavi('email')} />
        <Oblast
          oznaka="Napomena"
          className="col-span-2"
          rows={2}
          value={k.napomena}
          onChange={postavi('napomena')}
        />
        {greska && k.naziv.trim() && <p className="col-span-2 text-crvena">{greska}</p>}
        <button type="submit" hidden />
      </form>
    </Dijalog>
  )
}
