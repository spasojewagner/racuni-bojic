import type { Api } from '../shared/tipovi'

declare global {
  interface Window {
    api: Api
  }
}
