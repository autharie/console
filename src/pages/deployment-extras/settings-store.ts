import type { Schemas } from '@/api/api.client'
import { deploymentFor, releasesFor, stepsFor } from '@/data/deployment-extras/settings'
import { subscriptionFor, subscriptionOf, tierByCode } from '@/data/deployment-extras/tiers'
import { OFFERS } from '@/data/fixtures'
import type { InFlightUpgrade } from '@/domain/upgrades/progress'
import { keyedStore } from './store'

interface SettingsState {
  deployment: Schemas.Deployment
  subscription: Schemas.SubscriptionResponse
  releases: Schemas.ReleaseAvailability[]
  inFlight: InFlightUpgrade | null
}

export const settingsStore = keyedStore<SettingsState>((deploymentId) => ({
  deployment: deploymentFor(deploymentId),
  subscription: subscriptionFor(deploymentId),
  releases: releasesFor(deploymentId),
  inFlight: null,
}))

/** How long each version of an upgrade stays on screen as the step being applied. */
const STEP_MS = 5000

const now = () => new Date().toISOString()

export function changeTier(deploymentId: string, code: string) {
  const tier = tierByCode(code)
  const resources = OFFERS.find((entry) => entry.offer === tier.offer)?.resources

  settingsStore(deploymentId).update((current) => ({
    ...current,
    subscription: subscriptionOf(tier, now()),
    deployment: {
      ...current.deployment,
      offer: tier.offer,
      resources: resources ?? current.deployment.resources,
      updated_at: now(),
    },
  }))
}

export function saveUpgradeSettings(
  deploymentId: string,
  request: Schemas.SetUpgradeSettingsRequest
) {
  const window = request.maintenance_window

  settingsStore(deploymentId).update((current) => ({
    ...current,
    deployment: {
      ...current.deployment,
      auto_upgrade: request.auto_upgrade,
      maintenance_window: window
        ? {
            day: window.day,
            start: window.start,
            duration: window.minutes,
            timezone: window.timezone,
          }
        : null,
      updated_at: now(),
    },
  }))
}

export function startUpgrade(deploymentId: string, version: string) {
  const store = settingsStore(deploymentId)
  const { deployment, releases } = store.get()
  const steps = stepsFor(releases, version)

  store.update((current) => ({
    ...current,
    inFlight: {
      from: deployment.version,
      target: version,
      steps,
      current: deployment.version,
      started_at: now(),
    },
  }))

  steps.forEach((step, index) => {
    setTimeout(
      () => {
        store.update((current) =>
          current.inFlight?.target === version
            ? { ...current, inFlight: { ...current.inFlight, current: step } }
            : current
        )
      },
      (index + 1) * STEP_MS
    )
  })

  setTimeout(
    () => {
      store.update((current) => ({
        ...current,
        inFlight: null,
        deployment: { ...current.deployment, version, updated_at: now() },
      }))
    },
    steps.length * STEP_MS + 1500
  )
}

export function markDeleting(deploymentId: string) {
  settingsStore(deploymentId).update((current) => ({
    ...current,
    deployment: { ...current.deployment, status: 'deleting' },
  }))
}
