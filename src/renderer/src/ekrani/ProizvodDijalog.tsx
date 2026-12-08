import { useState } from 'react'
import type { Proizvod } from '../../../shared/tipovi'
import { formatIznos, procitajCenu } from '../../../shared/novac'
import { JEDINICE_MERE } from '../../../shared/dokument'
import { Dijalog } from '../komponente/Dijalog'
import { Dugme, Izbor, Polje } from '../komponente/ui'
import { useObavestenja } from '../komponente/obavestenjaKontekst'

interface Props {
  proizvod: Proizvod | null
  onZatvori: () => void
  onSacuvano: (p: Proizvod) => void
}

export function ProizvodDijalog({ proizvod, onZatvori, onSacuvano }: Props): React.JSX.Element {
  const obavestenja = useObavestenja()
  const [naziv, setNaziv] = useState(proizvod?.naziv ?? '')
  const [jm, setJm] = useState(proizvod?.jm ?? 'kg')
  const [cenaTekst, setCenaTekst] = useState(proizvod ? formatIznos(proizvod.cenaPara) : '')
  const [greske, setGreske] = useState<{ naziv?: string; cena?: string; opsta?: string }>({})
  const [cuva, setCuva] = useState(false)

  async function sacuvaj(e?: React.FormEvent): Promise<void> {
    e?.preventDefault()
    const cenaPara = procitajCenu(cenaTekst)
    const nove: typeof greske = {}
    if (!naziv.trim()) nove.naziv = 'Upišite naziv proizvoda.'
    if (cenaPara === null || cenaPara < 0) nove.cena = 'Upišite cenu, npr. 1.200 ili 1200,50.'
    setGreske(nove)
    if (nove.naziv || nove.cena || cenaPara === null) return
    setCuva(true)
    try {
      const sacuvan = await window.api.proizvodi.sacuvaj({
        id: proizvod?.id,
        sifra: proizvod?.sifra ?? '',
        naziv,
        jm,
        cenaPara,
        pdvStopa: proizvod?.pdvStopa ?? 0
      })
      obavestenja.uspeh(
        proizvod
          ? `Proizvod „${sacuvan.naziv}“ je izmenjen.`
          : `Proizvod „${sacuvan.naziv}“ je dodat.`
      )
      onSacuvano(sacuvan)
    } catch (err) {
      setGreske({ opsta: (err as Error).message })
    } finally {
      setCuva(false)
    }
  }

  return (
    <Dijalog
      naslov={proizvod ? 'Izmena proizvoda' : 'Novi proizvod'}
      otvoren
      onZatvori={onZatvori}
      dugmad={
        <>
          <Dugme onClick={onZatvori}>Otkaži</Dugme>
          <Dugme varijanta="glavno" onClick={() => sacuvaj()} disabled={cuva}>
            {cuva ? 'Čuvam…' : 'Sačuvaj proizvod'}
          </Dugme>
        </>
      }
    >
      <form onSubmit={sacuvaj} className="grid grid-cols-2 gap-x-5 gap-y-4">
        <Polje
          oznaka="Naziv proizvoda"
          className="col-span-2"
          autoFocus
          value={naziv}
          onChange={(e) => setNaziv(e.target.value)}
          greska={greske.naziv}
          placeholder="npr. Mladi kajmak"
        />
        <Izbor oznaka="Jedinica mere" value={jm} onChange={(e) => setJm(e.target.value)}>
          {JEDINICE_MERE.map((j) => (
            <option key={j} value={j}>
              {j}
            </option>
          ))}
        </Izbor>
        <Polje
          oznaka="Cena u dinarima"
          inputMode="decimal"
          value={cenaTekst}
          onChange={(e) => setCenaTekst(e.target.value)}
          onBlur={() => {
            const p = procitajCenu(cenaTekst)
            if (p !== null) setCenaTekst(formatIznos(p))
          }}
          greska={greske.cena}
          pomoc="Na računu može da se promeni za svakog kupca."
          placeholder="npr. 1.200"
        />
        {greske.opsta && <p className="col-span-2 text-crvena">{greske.opsta}</p>}
        <button type="submit" hidden />
      </form>
    </Dijalog>
  )
}
