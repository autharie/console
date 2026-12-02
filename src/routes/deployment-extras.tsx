import { createRoute, redirect, type AnyRoute } from '@tanstack/react-router'
import { DeploymentBrandingLayout } from '@/components/layout/deployment-branding-layout'
import { DeploymentSettingsLayout } from '@/components/layout/deployment-settings-layout'
import { DeploymentTabLayout } from '@/components/layout/deployment-tab-layout'
import { deploymentPath } from '@/data/ids'
import { AgentsPage } from '@/pages/deployment-extras/agents'
import { BrandingPage } from '@/pages/deployment-extras/branding'
import { SettingsAutomaticUpgradesPage } from '@/pages/deployment-extras/settings-automatic-upgrades'
import { SettingsDangerPage } from '@/pages/deployment-extras/settings-danger'
import { SettingsGeneralPage } from '@/pages/deployment-extras/settings-general'
import { SettingsResourcesPage } from '@/pages/deployment-extras/settings-resources'
import { SettingsVersionPage } from '@/pages/deployment-extras/settings-version'
import { WebhookDetailPage } from '@/pages/deployment-extras/webhook-detail'
import { WebhookFormPage } from '@/pages/deployment-extras/webhook-form'
import { WebhooksPage } from '@/pages/deployment-extras/webhooks'

type Params = { deploymentId: string }

/** Where a page that used to live under Settings, or under a former name, went. */
const redirectTo =
  (suffix: string) =>
  ({ params }: { params: unknown }): never => {
    throw redirect({ to: deploymentPath((params as Params).deploymentId, suffix) })
  }

/**
 * The deployment tabs this area owns: Branding, Webhooks, Agents and Settings.
 * Attach the result to the route of `/organisations/$organisationId/deployments/$deploymentId`.
 */
export function deploymentExtrasRoutes(deploymentRoute: AnyRoute): AnyRoute[] {
  const route = (path: string, parent: AnyRoute, component?: () => React.JSX.Element) =>
    createRoute({ getParentRoute: () => parent, path, component })

  const brandingLayout = createRoute({
    getParentRoute: () => deploymentRoute,
    path: '/branding',
    component: DeploymentBrandingLayout,
  })
  const brandingIndex = createRoute({
    getParentRoute: () => brandingLayout,
    path: '/',
    beforeLoad: redirectTo('/branding/universal-login'),
  })
  const universalLogin = route('/universal-login', brandingLayout, BrandingPage)

  // "Customization" was this tab's name before it grew into Branding.
  const customization = createRoute({
    getParentRoute: () => deploymentRoute,
    path: '/customization',
    beforeLoad: redirectTo('/branding/universal-login'),
  })

  // Not `deployment-tab`, the id the backups and security routes may use under the same parent.
  const tabLayout = createRoute({
    getParentRoute: () => deploymentRoute,
    id: 'deployment-extras-tab',
    component: DeploymentTabLayout,
  })
  const webhooks = route('/webhooks', tabLayout, WebhooksPage)
  const webhookNew = route('/webhooks/new', tabLayout, WebhookFormPage)
  const webhookDetail = route('/webhooks/$webhookId', tabLayout, WebhookDetailPage)
  const webhookEdit = route('/webhooks/$webhookId/edit', tabLayout, WebhookFormPage)
  const agents = route('/agents', tabLayout, AgentsPage)

  const settingsLayout = createRoute({
    getParentRoute: () => deploymentRoute,
    path: '/settings',
    component: DeploymentSettingsLayout,
  })
  const settingsRoutes = [
    route('/', settingsLayout, SettingsGeneralPage),
    route('/resources', settingsLayout, SettingsResourcesPage),
    route('/version', settingsLayout, SettingsVersionPage),
    route('/automatic-upgrades', settingsLayout, SettingsAutomaticUpgradesPage),
    route('/danger', settingsLayout, SettingsDangerPage),
    ...(
      [
        ['/network-access', '/security'],
        ['/branding', '/branding/universal-login'],
        ['/backups', '/backups'],
      ] as const
    ).map(([from, to]) =>
      createRoute({ getParentRoute: () => settingsLayout, path: from, beforeLoad: redirectTo(to) })
    ),
  ]

  return [
    brandingLayout.addChildren([brandingIndex, universalLogin]),
    customization,
    tabLayout.addChildren([webhooks, webhookNew, webhookDetail, webhookEdit, agents]),
    settingsLayout.addChildren(settingsRoutes),
  ]
}
