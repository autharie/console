import { UserManager, WebStorageStateStore } from 'oidc-client-ts'

import { appConfig } from '@/lib/config'

export const CALLBACK_PATH = '/callback'

export const userManager = new UserManager({
  authority: appConfig().oidcIssuerUrl,
  client_id: appConfig().oidcClientId,
  redirect_uri: `${window.location.origin}${CALLBACK_PATH}`,
  post_logout_redirect_uri: `${window.location.origin}/`,
  response_type: 'code',
  scope: 'openid profile email',
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
  automaticSilentRenew: true,
})
