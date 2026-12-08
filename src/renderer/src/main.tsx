import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/source-sans-3/700.css'
import './styles.css'

import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ObavestenjaProvider } from './komponente/Obavestenja'

// Prozor za štampu učitava samo šablon dokumenta (i njegov CSS za papir).
// eslint-disable-next-line react-refresh/only-export-components
const StampaEkran = lazy(() => import('./ekrani/StampaEkran'))
const stampa = window.location.hash.match(/^#\/stampa\/(\d+)/)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {stampa ? (
      <Suspense fallback={null}>
        <StampaEkran id={Number(stampa[1])} />
      </Suspense>
    ) : (
      <ObavestenjaProvider>
        <App />
      </ObavestenjaProvider>
    )}
  </StrictMode>
)
