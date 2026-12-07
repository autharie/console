import type { Schemas } from '@/api/api.client'
import {
  cachedFlags,
  cachedPlane,
  cachedTenant,
  platformActions,
  platformKeys,
  readCached,
} from '@/api/platform.api'
import { CopyButton } from '@/components/mockup'
import {
  infoDialog,
  openDialog,
  registerAction,
  registerConfirm,
  registerSheet,
  closeLayer,
  toast,
  type ConfirmOptions,
} from '@/components/mockup/layer'
import { Input } from '@/components/ui/input'
import { go, orgPath, platformPath } from '@/lib/nav'
import { AnnouncementSheet } from './pages/feature/announcement-sheet'
import { DeleteSurveyDialog } from './pages/feature/delete-survey-dialog'
import { RegisterSheet } from './pages/feature/register-sheet'
import { OfferSheet } from './pages/feature/offer-sheet'
import { PublishReleaseSheet, ReleaseDetailSheet } from './pages/feature/release-sheets'
import { UptimeSheet } from './pages/feature/uptime-sheet'
import { attempt } from './notify'
import { KIND_LABELS, STATUS_LABELS, toKind, toStatus } from './releases/status'
import type { Release } from './types'

const tenantOf = cachedTenant
const planeOf = cachedPlane
const releaseOf = (kind: Schemas.DeploymentKind, version: string) =>
  readCached<Release[]>(platformKeys.releases(kind))?.find((r) => r.version === version)
const flagOf = (key: string) => cachedFlags().find((f) => f.key === key)

const suspendConfirm = (id: string): ConfirmOptions | null => {
  const tenant = tenantOf(id)
  if (!tenant) return null
  return {
    title: `Suspend ${tenant.name}?`,
    body: `Sign-ins stop on its ${tenant.deployments} deployments. Data is kept and you can reactivate it.`,
    typeToConfirm: tenant.slug,
    confirmLabel: 'Suspend organisation',
    danger: true,
    onConfirm: () => toast(`${tenant.name} suspended, logged in Trail`),
  }
}

const behalfConfirm = (id: string): ConfirmOptions | null => {
  const tenant = tenantOf(id)
  if (!tenant) return null
  return {
    title: `Act on behalf of ${tenant.name}?`,
    body: 'You see the console as its owner. Every action is logged in Trail with your name and this reason.',
    extra: (
      <div className='mb-4 grid gap-1.5'>
        <label htmlFor='behalf-reason' className='text-[13px] font-medium'>
          Reason
        </label>
        <Input id='behalf-reason' placeholder='Ticket number, e.g. #4512' />
      </div>
    ),
    confirmLabel: 'Continue',
    onConfirm: () =>
      attempt(async () => {
        const organisationId = await platformActions.actOnBehalf(tenant)
        go(orgPath(organisationId, 'overview'))
        toast(`Acting on behalf of ${tenant.name}`)
      }),
  }
}

const reissueConfirm = (id: string): ConfirmOptions | null => {
  const plane = planeOf(id)
  if (!plane) return null
  return {
    title: `Re-issue the credential of ${plane.name}?`,
    body: 'The operator gets a new credential. The old one stops working at once.',
    confirmLabel: 'Re-issue',
    onConfirm: () =>
      attempt(async () => {
        const credential = await platformActions.reissueCredential(plane.id)
        infoDialog(
          'New data plane credential',
          <>
            <p className='m-0 mb-4 text-[13.5px] text-muted-foreground'>
              Give it to whoever runs {plane.name}. The old one no longer works.
            </p>
            <CopyButton strong value={credential.secret} onCopied={() => toast('Copied')} />
          </>
        )
      }),
  }
}

const drainConfirm = (id: string): ConfirmOptions | null => {
  const plane = planeOf(id)
  if (!plane) return null
  return {
    title: `Drain ${plane.name}?`,
    body: 'No new deployment is placed here. Deployments already on it keep running until you move them.',
    typeToConfirm: plane.name,
    confirmLabel: 'Drain',
    danger: true,
    onConfirm: () =>
      attempt(async () => {
        await platformActions.drain(plane.id)
        toast(`${plane.name} is draining, logged in Trail`)
      }),
  }
}

const removePlaneConfirm = (id: string): ConfirmOptions | null => {
  const plane = planeOf(id)
  if (!plane) return null
  return {
    title: `Remove ${plane.name}?`,
    body: 'The data plane is deleted from the platform. It can only be removed once no live deployment is hosted on it.',
    typeToConfirm: plane.name,
    confirmLabel: 'Remove data plane',
    danger: true,
    onConfirm: () =>
      attempt(async () => {
        await platformActions.removeDataPlane(plane.id)
        go(platformPath('dataplanes'))
        toast(`${plane.name} removed, logged in Trail`)
      }),
  }
}

const startUpgradeConfirm = (arg: string): ConfirmOptions => {
  const [target, version] = arg.split('|')
  const all = target === 'all'
  return {
    title: `Upgrade ${all ? 'every data plane' : target} to operator ${version}?`,
    body: 'Each operator upgrades in 4 steps. Deployments keep running.',
    confirmLabel: 'Start upgrade',
    onConfirm: () =>
      attempt(async () => {
        const already = await platformActions.requestUpgrade(all ? 'all' : target, version)
        toast(already ? 'Already requested' : 'Upgrade requested')
      }),
  }
}

const moveConfirm = (arg: string): ConfirmOptions | null => {
  const [rawKind, version = '', rawStatus] = arg.split(':')
  const kind = toKind(rawKind)
  const status = toStatus(rawStatus)
  if (!kind || !status) return null
  const release = releaseOf(kind, version)
  if (!release) return null
  const label = STATUS_LABELS[status]
  const body =
    status === 'withdrawn'
      ? release.deployments > 0
        ? `No new deployment can use it and no upgrade goes to it. ${release.deployments} deployment${release.deployments === 1 ? ' is' : 's are'} still on it and keep running.`
        : 'No new deployment can use it and no upgrade goes to it. Nothing runs it.'
      : `${KIND_LABELS[kind]} ${release.version} moves to ${label.toLowerCase()}. It cannot move back.`
  return {
    title: `Move ${release.version} to ${label.toLowerCase()}?`,
    body,
    typeToConfirm: status === 'withdrawn' ? release.version : undefined,
    confirmLabel: `Move to ${label.toLowerCase()}`,
    danger: status === 'withdrawn',
    onConfirm: () =>
      attempt(async () => {
        await platformActions.moveRelease(kind, release.version, status)
        closeLayer()
        toast(`${release.version} is now ${label.toLowerCase()}`)
      }),
  }
}

const offerConfirm = (arg: string): ConfirmOptions | null => {
  const [rawKind, version = ''] = arg.split(':')
  const kind = toKind(rawKind)
  if (!kind) return null
  const release = releaseOf(kind, version)
  if (!release) return null
  return {
    title: `Offer ${release.version} to everyone?`,
    body: 'Every organisation on every plan is offered this version. It cannot be narrowed again.',
    confirmLabel: 'Offer to everyone',
    onConfirm: () =>
      attempt(async () => {
        await platformActions.offerReleaseToEveryone(kind, release.version)
        closeLayer()
        toast(`${release.version} offered to everyone`)
      }),
  }
}

const deleteFlagConfirm = (key: string): ConfirmOptions | null => {
  const flag = flagOf(key)
  if (!flag) return null
  const count = Object.keys(flag.overrides).length
  return {
    title: `Delete ${key}?`,
    body: `Code that reads this flag falls back to its built-in value. ${count} override${count === 1 ? '' : 's'} will be removed.`,
    typeToConfirm: key,
    confirmLabel: 'Delete flag',
    danger: true,
    onConfirm: () =>
      attempt(async () => {
        await platformActions.deleteFlag(key)
        go(platformPath('features'))
        toast(`${key} deleted`)
      }),
  }
}

registerSheet('register', () => <RegisterSheet />)
registerSheet('announcement', (id) => <AnnouncementSheet id={id} />)
registerSheet('release', (kind) => <PublishReleaseSheet kind={toKind(kind) ?? 'ferriskey'} />)
registerSheet('offer', (arg) => <OfferSheet arg={arg} />)
registerSheet('uptime', (id) => <UptimeSheet deploymentId={id} />)
registerSheet('rel', (arg) => {
  const [rawKind, version = ''] = arg.split(':')
  return <ReleaseDetailSheet kind={toKind(rawKind) ?? 'ferriskey'} version={version} />
})

registerConfirm('suspend', suspendConfirm)
registerConfirm('behalf', behalfConfirm)
registerConfirm('reissue', reissueConfirm)
registerConfirm('drain', drainConfirm)
registerConfirm('rmplane', removePlaneConfirm)
registerConfirm('startup', startUpgradeConfirm)
registerConfirm('move', moveConfirm)
registerConfirm('offer', offerConfirm)
registerConfirm('delflag', deleteFlagConfirm)

registerAction('unsuspend', async (id) => {
  const tenant = tenantOf(id)
  if (!tenant) return
  toast(`${tenant.name} reactivated`)
})
registerAction('undrain', async (id) => {
  const plane = planeOf(id)
  if (!plane) return
  await attempt(async () => {
    await platformActions.undrain(id)
    toast(`${plane.name} accepts deployments again`)
  })
})
registerAction('mapstd', async () => {
  await platformActions.mapStandardStorage()
  toast('Retrying with storage class "standard"')
})
registerAction('delsurvey', (deployment) =>
  openDialog(<DeleteSurveyDialog deployment={deployment} />)
)
