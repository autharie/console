import { getRouteApi } from '@tanstack/react-router'

import { dropUndefined } from '@/lib/search'

import { BackupsFeature } from './backups-feature'
import { LogsFeature } from './logs-feature'
import { OverviewFeature } from './overview-feature'
import { SecurityFeature } from './security-feature'
import { SettingsGeneralFeature } from './settings-general-feature'
import {
  SettingsDangerFeature,
  SettingsResourcesFeature,
  SettingsVersionFeature,
} from './settings-misc-features'
import { TracesFeature } from './traces-feature'
import { UsageFeature } from './usage-feature'

const base = '/o/$orgId/deployments/$deploymentId'

const merge = <T extends object>(prev: T, patch: Partial<T>): T =>
  dropUndefined({ ...prev, ...patch })

const overview = getRouteApi(`${base}/overview`)
const logs = getRouteApi(`${base}/observability/logs`)
const traces = getRouteApi(`${base}/observability/traces`)
const usage = getRouteApi(`${base}/observability/usage`)
const backups = getRouteApi(`${base}/backups`)
const security = getRouteApi(`${base}/security`)
const general = getRouteApi(`${base}/settings/general`)
const resources = getRouteApi(`${base}/settings/resources`)
const version = getRouteApi(`${base}/settings/version`)
const danger = getRouteApi(`${base}/settings/danger`)

export function OverviewPage() {
  const { orgId, deploymentId } = overview.useParams()
  const navigate = overview.useNavigate()
  return (
    <OverviewFeature
      orgId={orgId}
      deploymentId={deploymentId}
      search={overview.useSearch()}
      onSearch={(patch) => void navigate({ search: (prev) => merge(prev, patch) })}
    />
  )
}

export function LogsPage() {
  const { orgId, deploymentId } = logs.useParams()
  const navigate = logs.useNavigate()
  return (
    <LogsFeature
      orgId={orgId}
      deploymentId={deploymentId}
      search={logs.useSearch()}
      onSearch={(patch, replace) =>
        void navigate({ search: (prev) => merge(prev, patch), replace })
      }
    />
  )
}

export function TracesPage() {
  const { orgId, deploymentId } = traces.useParams()
  const navigate = traces.useNavigate()
  return (
    <TracesFeature
      orgId={orgId}
      deploymentId={deploymentId}
      search={traces.useSearch()}
      onSearch={(patch, replace) =>
        void navigate({ search: (prev) => merge(prev, patch), replace })
      }
    />
  )
}

export function UsagePage() {
  const { deploymentId } = usage.useParams()
  const navigate = usage.useNavigate()
  return (
    <UsageFeature
      deploymentId={deploymentId}
      search={usage.useSearch()}
      onSearch={(patch) => void navigate({ search: (prev) => merge(prev, patch) })}
    />
  )
}

export function BackupsPage() {
  const { orgId, deploymentId } = backups.useParams()
  const navigate = backups.useNavigate()
  return (
    <BackupsFeature
      orgId={orgId}
      deploymentId={deploymentId}
      search={backups.useSearch()}
      onSearch={(patch) => void navigate({ search: (prev) => merge(prev, patch) })}
    />
  )
}

export function SecurityPage() {
  const { orgId, deploymentId } = security.useParams()
  const navigate = security.useNavigate()
  return (
    <SecurityFeature
      orgId={orgId}
      deploymentId={deploymentId}
      search={security.useSearch()}
      onSearch={(patch) => void navigate({ search: (prev) => merge(prev, patch) })}
    />
  )
}

export function GeneralPage() {
  return <SettingsGeneralFeature deploymentId={general.useParams().deploymentId} />
}

export function ResourcesPage() {
  const navigate = resources.useNavigate()
  return (
    <SettingsResourcesFeature
      deploymentId={resources.useParams().deploymentId}
      search={resources.useSearch()}
      onSearch={(patch) => void navigate({ search: (prev) => merge(prev, patch) })}
    />
  )
}

export function VersionPage() {
  const navigate = version.useNavigate()
  return (
    <SettingsVersionFeature
      deploymentId={version.useParams().deploymentId}
      search={version.useSearch()}
      onSearch={(patch) => void navigate({ search: (prev) => merge(prev, patch) })}
    />
  )
}

export function DangerPage() {
  return <SettingsDangerFeature deploymentId={danger.useParams().deploymentId} />
}
