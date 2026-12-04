import './index.css'
import { loadAppConfig } from './lib/config'

// The configuration comes from /config.json, written when the container
// starts. Every module that reads it (the API client, the OIDC user manager)
// is imported only once it has loaded.
const root = document.getElementById('root')!

loadAppConfig()
  .then(() => import('./app'))
  .then(({ renderApp }) => renderApp(root))
  .catch((error: unknown) => {
    root.textContent = `The console could not start: ${error instanceof Error ? error.message : String(error)}`
  })
