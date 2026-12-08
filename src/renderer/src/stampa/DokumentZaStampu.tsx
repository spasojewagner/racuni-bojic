// Šablon odštampanog dokumenta. Crta se iz SNIMKA podataka sačuvanog uz dokument,
// pa stari računi izgledaju isto i kad se kasnije promene podaci kupca ili gazdinstva.
import './racun.css'
import logo from '../assets/logo.webp'
import type { Dokument } from '../../../shared/tipovi'
import { formatDatum, formatIznos, formatKolicina, obracunDokumenta } from '../../../shared/novac'
import { iznosSlovima } from '../../../shared/slovima'
import { NAZIV_TIPA } from '../../../shared/dokument'

function Red({
  klasa,
  oznaka,
  vrednost
}: {
  klasa: string
  oznaka?: string
  vrednost: string
}): React.JSX.Element | null {
  if (!vrednost) return null
  return (
    <div className={klasa}>
      {oznaka && <span className="k">{oznaka}</span>}
      {vrednost}
    </div>
  )
}

function List({ d, primerak }: { d: Dokument; primerak: string }): React.JSX.Element {
  const { firma, kupac } = d
  const { redovi, zbir } = obracunDokumenta(d.stavke)
  const uPdv = firma.uSistemuPdv
  const imaSifru = redovi.some((r) => r.sifra)
  const imaRabat = redovi.some((r) => r.rabat !== 0)
  const jeRacun = d.tip === 'RACUN'
  const adresaFirme = [firma.adresa, firma.mesto].filter(Boolean).join(', ')
  const adresaKupca = [kupac.adresa, kupac.mesto].filter(Boolean).join(', ')

  return (
    <section className={`list ${primerak === 'ORIGINAL' ? 'original' : 'kopija'}`}>
      {d.status === 'STORNIRAN' && <div className="storno-zig">STORNIRAN</div>}
      <header className="zaglavlje">
        <div className="izdavalac">
          <img className="logo" src={logo} alt="" />
          <div>
            <div className="izdavalac-naziv">{firma.naziv}</div>
            {firma.opis && <div className="izdavalac-opis lbl">{firma.opis}</div>}
            <Red klasa="izdavalac-red" vrednost={adresaFirme} />
            <Red klasa="izdavalac-red" oznaka="PIB" vrednost={firma.pib} />
            <Red klasa="izdavalac-red" oznaka="MB" vrednost={firma.mb} />
            <Red klasa="izdavalac-red" oznaka="BPG" vrednost={firma.bpg} />
            <Red klasa="izdavalac-red" oznaka="Tekući račun" vrednost={firma.tekuciRacun} />
            <Red klasa="izdavalac-red" oznaka="Tel." vrednost={firma.telefon} />
            <Red klasa="izdavalac-red" oznaka="E-mail" vrednost={firma.email} />
          </div>
        </div>
        <div className="dok">
          <div className="primerak">{primerak}</div>
          <div className="dok-tip">{NAZIV_TIPA[d.tip]}</div>
          <div className="dok-broj num">
            <span className="k">br.</span>
            {d.broj}
          </div>
        </div>
      </header>

      <section className="strane">
        <div className="kupac">
          <div className="lbl">Kupac</div>
          <div className="kupac-naziv">{kupac.naziv}</div>
          <Red klasa="kupac-red" vrednost={adresaKupca} />
          <Red klasa="kupac-red" oznaka="PIB" vrednost={kupac.pib} />
          <Red klasa="kupac-red" oznaka="MB" vrednost={kupac.mb} />
        </div>
        <dl className="detalji">
          {d.mestoIzdavanja && (
            <>
              <dt>Mesto izdavanja</dt>
              <dd>{d.mestoIzdavanja}</dd>
            </>
          )}
          <dt>Datum izdavanja</dt>
          <dd className="num">{formatDatum(d.datumIzdavanja)}</dd>
          <dt>Datum prometa</dt>
          <dd className="num">{formatDatum(d.datumPrometa)}</dd>
          {d.mestoIsporuke && (
            <>
              <dt>Mesto isporuke</dt>
              <dd>{d.mestoIsporuke}</dd>
            </>
          )}
          {d.rokPlacanja && (
            <>
              <dt>Rok plaćanja</dt>
              <dd className="num">{formatDatum(d.rokPlacanja)}</dd>
            </>
          )}
        </dl>
      </section>

      <table className="stavke">
        <thead>
          <tr>
            <th className="rb">R.br.</th>
            {imaSifru && <th className="sifra">Šifra</th>}
            <th className="naziv">Naziv dobra / usluge</th>
            <th className="jm">J.m.</th>
            <th className="br kol">Količina</th>
            <th className="br cena">Cena</th>
            {imaRabat && <th className="br rabat">Rabat</th>}
            {uPdv && <th className="br pdv">PDV %</th>}
            <th className="br iznos">{uPdv ? 'Iznos sa PDV' : 'Iznos'}</th>
          </tr>
        </thead>
        <tbody>
          {redovi.map((r, i) => (
            <tr key={i}>
              <td className="rb">{i + 1}.</td>
              {imaSifru && <td className="sifra">{r.sifra}</td>}
              <td className="naziv">{r.naziv}</td>
              <td className="jm">{r.jm}</td>
              <td className="br kol num">{formatKolicina(r.kolicina, r.jm)}</td>
              <td className="br cena num">{formatIznos(r.cenaPara)}</td>
              {imaRabat && (
                <td className="br rabat num">
                  {r.rabatProcenat ? `${String(r.rabatProcenat).replace('.', ',')}%` : ''}
                </td>
              )}
              {uPdv && <td className="br pdv num">{r.pdvStopa}</td>}
              <td className="br iznos num">{formatIznos(r.ukupno)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="obracun">
        <div className="slovima">
          <div className="lbl">Slovima</div>
          <div className="slovima-tekst">{iznosSlovima(zbir.ukupno)}</div>
        </div>
        <table className="zbir">
          <tbody>
            {(imaRabat || uPdv) && (
              <tr>
                <th>Iznos</th>
                <td className="num">{formatIznos(zbir.bruto)}</td>
              </tr>
            )}
            {imaRabat && (
              <tr>
                <th>Rabat</th>
                <td className="num">{formatIznos(-zbir.rabat)}</td>
              </tr>
            )}
            {uPdv && (
              <>
                <tr>
                  <th>Poreska osnovica</th>
                  <td className="num">{formatIznos(zbir.osnovica)}</td>
                </tr>
                <tr>
                  <th>PDV</th>
                  <td className="num">{formatIznos(zbir.pdv)}</td>
                </tr>
              </>
            )}
            <tr className="za-uplatu">
              <th>{jeRacun ? 'Za uplatu' : 'Ukupno'}</th>
              <td className="num">
                {formatIznos(zbir.ukupno)}
                <span className="valuta">RSD</span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="napomene">
        {d.status === 'STORNIRAN' && (
          <p>
            <strong>Dokument je storniran.</strong> {d.stornoRazlog}
          </p>
        )}
        {!uPdv && firma.napomenaPdv && (
          <p>
            <strong>{firma.napomenaPdv}</strong>
          </p>
        )}
        {jeRacun && firma.tekuciRacun && (
          <p>
            Uplatu izvršiti na tekući račun <strong>{firma.tekuciRacun}</strong>, poziv na broj{' '}
            <strong>{d.broj.replace('/', '-')}</strong>.
          </p>
        )}
        {d.napomena && <p>{d.napomena}</p>}
      </section>

      <footer className="potpisi">
        <div className="potpis">
          <div className="lbl">{jeRacun ? 'Račun izdao' : 'Robu izdao'}</div>
          <div className="potpis-ime">{firma.izdao}</div>
          <div className="potpis-linija" />
          <div className="potpis-sub">potpis</div>
        </div>
        <div className="mp">M.P.</div>
        <div className="potpis">
          <div className="lbl">Robu primio</div>
          <div className="potpis-ime" />
          <div className="potpis-linija" />
          <div className="potpis-sub">ime, prezime i potpis</div>
        </div>
      </footer>
    </section>
  )
}

export function DokumentZaStampu({
  dokument,
  primerci,
  samoOriginal = false
}: {
  dokument: Dokument
  primerci: string[]
  samoOriginal?: boolean
}): React.JSX.Element {
  return (
    <div className={`stampa-root ${samoOriginal ? 'samo-original' : ''}`}>
      {primerci.map((p, i) => (
        <List key={i} d={dokument} primerak={p} />
      ))}
    </div>
  )
}
