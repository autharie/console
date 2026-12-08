import { createRoute } from '@tanstack/react-router'

import { EmailFeature } from '@/domain/branding/pages/feature/email-feature'
import { LoginFeature } from '@/domain/branding/pages/feature/login-feature'
import { PhoneFeature } from '@/domain/branding/pages/feature/phone-feature'
import { parseEmailSearch, parseLoginSearch, parsePhoneSearch } from '@/domain/branding/search'
import { rootRoute } from '@/router'

const base = '/o/$orgId/deployments/$deploymentId/realms/$realmId/branding'

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/login`,
  validateSearch: parseLoginSearch,
  component: LoginFeature,
})

const emailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/email`,
  validateSearch: parseEmailSearch,
  component: EmailFeature,
})

const phoneRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/phone`,
  validateSearch: parsePhoneSearch,
  component: PhoneFeature,
})

export const brandingRoutes = [loginRoute, emailRoute, phoneRoute]
