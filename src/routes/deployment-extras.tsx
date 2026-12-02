import { createRoute, redirect, type AnyRoute } from '@tanstack/react-router'
import { DeploymentBrandingLayout } from '@/components/layout/deployment-branding-layout'
import { DeploymentSettingsLayout } from '@/components/layout/deployment-settings-layout'
import { DeploymentTabLayout } from '@/components/layout/deployment-tab-layout'
import { deploymentPath } from '@/data/ids'
import PageAgentsFeature from '@/domain/agents/pages/feature/page-agents-feature'
import PageBrandingFeature from '@/domain/deployments/pages/feature/page-branding-feature'
import PageDeploymentDangerFeature from '@/domain/deployments/pages/feature/page-deployment-danger-feature'
import PageDeploymentGeneralFeature from '@/domain/deployments/pages/feature/page-deployment-general-feature'
import PageDeploymentResourcesFeature from '@/domain/deployments/pages/feature/page-deployment-resources-feature'
import PageAutomaticUpgradesFeature from '@/domain/upgrades/pages/feature/page-automatic-upgrades-feature'
import PageVersionFeature from '@/domain/upgrades/pages/feature/page-version-feature'
import PageWebhookDetailFeature from '@/domain/webhooks/pages/feature/page-webhook-detail-feature'
import PageWebhookFormFeature from '@/domain/webhooks/pages/feature/page-webhook-form-feature'
import PageWebhooksFeature from '@/domain/webhooks/pages/feature/page-webhooks-feature'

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
  const universalLogin = route('/universal-login', brandingLayout, PageBrandingFeature)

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
  const webhooks = route('/webhooks', tabLayout, PageWebhooksFeature)
  const webhookNew = route('/webhooks/new', tabLayout, PageWebhookFormFeature)
  const webhookDetail = route('/webhooks/$webhookId', tabLayout, PageWebhookDetailFeature)
  const webhookEdit = route('/webhooks/$webhookId/edit', tabLayout, PageWebhookFormFeature)
  const agents = route('/agents', tabLayout, PageAgentsFeature)

  const settingsLayout = createRoute({
    getParentRoute: () => deploymentRoute,
    path: '/settings',
    component: DeploymentSettingsLayout,
  })
  const settingsRoutes = [
    route('/', settingsLayout, PageDeploymentGeneralFeature),
    route('/resources', settingsLayout, PageDeploymentResourcesFeature),
    route('/version', settingsLayout, PageVersionFeature),
    route('/automatic-upgrades', settingsLayout, PageAutomaticUpgradesFeature),
    route('/danger', settingsLayout, PageDeploymentDangerFeature),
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
