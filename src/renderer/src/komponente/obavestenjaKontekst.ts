import { createContext, useContext } from 'react'

export interface ObavestenjaApi {
  uspeh: (tekst: string) => void
  greska: (tekst: string) => void
}

export const ObavestenjaCtx = createContext<ObavestenjaApi>({ uspeh: () => {}, greska: () => {} })

/** „Račun 229/26 je sačuvan.“ — kratka poruka u vrhu ekrana. */
export const useObavestenja = (): ObavestenjaApi => useContext(ObavestenjaCtx)
