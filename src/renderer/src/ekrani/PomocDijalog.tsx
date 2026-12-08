import { Dijalog } from '../komponente/Dijalog'
import { Dugme } from '../komponente/ui'

function Odeljak({
  naslov,
  children
}: {
  naslov: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section className="border-t border-linija pt-4 first:border-t-0 first:pt-0">
      <h3 className="mb-2 text-[1.1rem] font-bold">{naslov}</h3>
      {children}
    </section>
  )
}

export function PomocDijalog({ onZatvori }: { onZatvori: () => void }): React.JSX.Element {
  return (
    <Dijalog
      naslov="Kako se koristi program"
      otvoren
      onZatvori={onZatvori}
      sirina="max-w-2xl"
      dugmad={
        <Dugme varijanta="glavno" onClick={onZatvori}>
          Razumem
        </Dugme>
      }
    >
      <div className="space-y-4 text-[1.02rem] leading-relaxed">
        <Odeljak naslov="Novi račun">
          <ol className="list-decimal space-y-1 pl-6">
            <li>Kliknite „Računi“ levo, pa „Novi račun“ gore desno.</li>
            <li>Kod „Kupac“ počnite da kucate ime i izaberite kupca sa spiska.</li>
            <li>
              Broj računa se sam popuni sledećim brojem. Ako treba drugi, upišite ga u polje „Broj
              računa“.
            </li>
            <li>
              U prvom redu izaberite proizvod i upišite količinu. Cena se sama popuni, a možete je
              promeniti.
            </li>
            <li>Ispod se odmah vide ukupan iznos i iznos slovima.</li>
            <li>
              Kliknite „Sačuvaj i štampaj“, pa u novom prozoru „Štampaj“. Potpišite i overite
              pečatom.
            </li>
          </ol>
        </Odeljak>
        <Odeljak naslov="Ako pogrešite">
          <p>
            U spisku računa kliknite „Izmeni“, ispravite i sačuvajte. Tu može da se promeni i broj,
            a program pamti kako je račun izgledao pre izmene. Ako je račun već predat kupcu, a
            treba ga poništiti (npr. roba je vraćena), kliknite „Storniraj“. Račun napravljen
            greškom obrišite dugmetom „Obriši“ (kanta): nestaje sa spiska, a njegov broj postaje
            slobodan.
          </p>
        </Odeljak>
        <Odeljak naslov="Kupci i proizvodi">
          <p>
            Dodaju se u svojim ekranima ili direktno sa računa („Novi kupac“). Ništa se ne briše,
            nego se arhivira, da stari računi ostanu tačni.
          </p>
        </Odeljak>
        <Odeljak naslov="Gde su podaci">
          <p>
            Rezervna kopija se pravi sama pri svakom zatvaranju programa, u folderu Dokumenti ›
            Računi Bojić. Tamo je i PDF svakog odštampanog računa.
          </p>
        </Odeljak>
        <Odeljak naslov="Tastatura">
          <p>
            Enter prelazi na sledeće polje u stavkama. Esc zatvara ovakav prozor. Ctrl+S čuva račun.
          </p>
        </Odeljak>
      </div>
    </Dijalog>
  )
}
