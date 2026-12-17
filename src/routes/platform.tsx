import type { ComponentType } from 'react'
import { createRoute } from '@tanstack/react-router'

import '@/domain/platform/register'
import { AnnouncementEditorContainer } from '@/domain/platform/pages/feature/announcement-editor-container'
import { AnnouncementsContainer } from '@/domain/platform/pages/feature/announcements-container'
import { BillingContainer } from '@/domain/platform/pages/feature/billing-container'
import {
  DataPlaneContainer,
  DataPlanesContainer,
} from '@/domain/platform/pages/feature/dataplanes-container'
import {
  DeploymentContainer,
  DeploymentsContainer,
} from '@/domain/platform/pages/feature/deployments-container'
import { FeaturesContainer } from '@/domain/platform/pages/feature/features-container'
import { LocationsContainer } from '@/domain/platform/pages/feature/locations-container'
import { OffersContainer } from '@/domain/platform/pages/feature/offers-container'
import { OrganisationsContainer } from '@/domain/platform/pages/feature/organisations-container'
import { OverviewContainer } from '@/domain/platform/pages/feature/overview-container'
import { PlatformScope } from '@/domain/platform/pages/feature/platform-scope'
import { ReleasesContainer } from '@/domain/platform/pages/feature/releases-container'
import { TenantContainer } from '@/domain/platform/pages/feature/tenant-container'
import { TrailContainer } from '@/domain/platform/pages/feature/trail-container'
import { UpgradesContainer } from '@/domain/platform/pages/feature/upgrades-container'
import {
  parseBillingSearch,
  parseDeploymentsSearch,
  parseFeaturesSearch,
  parseOrganisationsSearch,
  parseOverviewSearch,
  parsePagedSearch,
  parseTenantSearch,
} from '@/domain/platform/search'
import { rootRoute } from '@/router'

const screen = <S extends Record<string, unknown>>(
  path: string,
  validateSearch: (raw: Record<string, unknown>) => S,
  Container: ComponentType
) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    validateSearch,
    component: () => (
      <PlatformScope>
        <Container />
      </PlatformScope>
    ),
  })

const base = '/platform'

const noSearch = (): Record<string, never> => ({})

export const platformRoutes = [
  screen(`${base}/overview`, parseOverviewSearch, OverviewContainer),
  screen(`${base}/billing`, parseBillingSearch, BillingContainer),
  screen(`${base}/deployments`, parseDeploymentsSearch, DeploymentsContainer),
  screen(`${base}/deployments/$deploymentId`, noSearch, DeploymentContainer),
  screen(`${base}/organisations`, parseOrganisationsSearch, OrganisationsContainer),
  screen(`${base}/organisations/$organisationId`, parseTenantSearch, TenantContainer),
  screen(`${base}/dataplanes`, parsePagedSearch, DataPlanesContainer),
  screen(`${base}/dataplanes/$dataplaneId`, parsePagedSearch, DataPlaneContainer),
  screen(`${base}/locations`, parsePagedSearch, LocationsContainer),
  screen(`${base}/upgrades`, parsePagedSearch, UpgradesContainer),
  screen(`${base}/releases`, parsePagedSearch, ReleasesContainer),
  screen(`${base}/offers`, parsePagedSearch, OffersContainer),
  screen(`${base}/announcements`, parsePagedSearch, AnnouncementsContainer),
  screen(`${base}/announcements/new`, noSearch, AnnouncementEditorContainer),
  screen(`${base}/announcements/$announcementId`, noSearch, AnnouncementEditorContainer),
  screen(`${base}/features`, parseFeaturesSearch, FeaturesContainer),
  screen(`${base}/trail`, parsePagedSearch, TrailContainer),
]
