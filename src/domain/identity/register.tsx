import { peek } from '@/api/mock/identity.db'
import {
  addDefaultRole,
  deleteEndpoint,
  deleteOrg,
  deletePolicy,
  deleteRole,
  removeDefaultRole,
  replayDeliveries,
  replayDelivery,
  requestSso,
  sendTestEvent,
  setUserStatus,
  toggleEndpoint,
} from '@/api/identity.api'
import {
  closeLayer,
  infoDialog,
  registerAction,
  registerConfirm,
  registerSheet,
  toast,
  type ConfirmOptions,
} from '@/components/mockup/layer'
import { Callout } from '@/components/mockup'
import { currentRoute, go, isSpaceRoute, realmPath, withSearch } from '@/lib/nav'
import { fmt } from '@/lib/seeded'

import { randomToken } from './lib/text'
import {
  endpointName,
  deliveryDate,
  deliveryLabel,
  replayTargets,
  summarizeReplays,
  withinRetention,
} from './lib/webhooks'
import { Mono } from './pages/ui/form'
import {
  SecretNotice,
  ApplicationSheet,
  NewApplicationSheet,
} from './pages/feature/sheets/application-sheets'
import { CedarSheet, ConnectAgentSheet, NewPolicySheet } from './pages/feature/sheets/agent-sheets'
import {
  NewOrgSheet,
  NewRoleSheet,
  OrganisationSheet,
  RoleSheet,
} from './pages/feature/sheets/org-role-sheets'
import { NewRealmSheet } from './pages/feature/sheets/realm-sheet'
import { ImportCsvSheet, NewUserSheet, UserSheet } from './pages/feature/sheets/user-sheets'
import {
  DeliverySheet,
  EndpointSheet,
  NewEndpointSheet,
} from './pages/feature/sheets/webhook-sheets'

registerSheet('newrealm', () => <NewRealmSheet />)
registerSheet('newapp', () => <NewApplicationSheet />)
registerSheet('app', (id) => <ApplicationSheet id={id} />)
registerSheet('newuser', () => <NewUserSheet />)
registerSheet('importcsv', () => <ImportCsvSheet />)
registerSheet('user', (id) => <UserSheet id={id} />)
registerSheet('newiorg', () => <NewOrgSheet />)
registerSheet('iorg', (id) => <OrganisationSheet id={id} />)
registerSheet('newrole', () => <NewRoleSheet />)
registerSheet('role', (id) => <RoleSheet id={id} />)
registerSheet('newpolicy', () => <NewPolicySheet />)
registerSheet('cedar', (id) => <CedarSheet id={id} />)
registerSheet('connectagent', () => <ConnectAgentSheet />)
registerSheet('newhook', () => <NewEndpointSheet />)
registerSheet('hook', (id) => <EndpointSheet id={id} />)
registerSheet('del', (id) => <DeliverySheet id={id} />)

const confirmUser = (build: (name: string, id: string) => ConfirmOptions) => (id: string) => {
  const user = peek.user(id)
  return user ? build(user.name, id) : null
}

registerConfirm(
  'disable',
  confirmUser((name, id) => ({
    title: `Disable ${name}?`,
    body: 'They are signed out everywhere and cannot sign in again until you enable them.',
    confirmLabel: 'Disable user',
    danger: true,
    onConfirm: async () => {
      await setUserStatus(id, 'er', 'Disabled')
      toast(`${name} disabled`)
    },
  }))
)

registerConfirm(
  'revokeall',
  confirmUser((name) => ({
    title: 'Sign out of every device?',
    body: `${name} is signed out of 2 sessions and must sign in again.`,
    confirmLabel: 'Revoke all sessions',
    onConfirm: () => toast(`All sessions of ${name} revoked`),
  }))
)

registerConfirm('rotate', (id) => {
  const application = peek.application(id)
  if (!application) return null
  return {
    title: 'Rotate the client secret?',
    body: `A new secret is created for ${application.name}. The old one keeps working for 24 hours, so you have time to deploy the new one.`,
    confirmLabel: 'Rotate secret',
    onConfirm: () =>
      infoDialog(
        'New client secret',
        <SecretNotice name={application.name} secret={`cs_${randomToken(32)}`} />
      ),
  }
})

registerConfirm('deliorg', (id) => {
  const org = peek.org(id)
  if (!org) return null
  return {
    title: `Delete ${org.name}?`,
    body: `Its ${fmt(org.members)} members stay in the realm but lose the organisation and its single sign-on.`,
    typeToConfirm: org.name,
    confirmLabel: 'Delete organisation',
    danger: true,
    onConfirm: async () => {
      await deleteOrg(id)
      closeLayer()
      toast(`${org.name} deleted`)
    },
  }
})

registerConfirm('delrole', (id) => {
  const role = peek.role(id)
  if (!role) return null
  return {
    title: `Delete role ${role.name}?`,
    body: `${fmt(role.users)} users lose it. Applications checking for it will deny them.`,
    typeToConfirm: role.name,
    confirmLabel: 'Delete role',
    danger: true,
    onConfirm: async () => {
      await deleteRole(id)
      closeLayer()
      toast(`Role ${role.name} deleted`)
    },
  }
})

registerConfirm('delpol', (id) => {
  const policy = peek.policy(id)
  if (!policy) return null
  const index = peek.policies().findIndex((p) => p.id === id)
  return {
    title: `Delete policy #${index + 1}?`,
    body:
      policy.effect === 'permit'
        ? 'Calls it allowed are denied from now on.'
        : 'Calls it blocked may be allowed again by a permit policy.',
    confirmLabel: 'Delete policy',
    danger: true,
    onConfirm: async () => {
      await deletePolicy(id)
      closeLayer()
      toast('Policy deleted')
    },
  }
})

registerConfirm('rotatehook', (id) => {
  const endpoint = peek.endpoint(id)
  if (!endpoint) return null
  return {
    title: 'Rotate the signing secret?',
    body: `A new secret is created for ${endpointName(endpoint)}. The old one keeps working for 24 hours, so you have time to deploy the new one.`,
    confirmLabel: 'Rotate secret',
    onConfirm: () =>
      infoDialog(
        'New signing secret',
        <SecretNotice name='your endpoint' secret={`whsec_${randomToken(24)}`} />
      ),
  }
})

registerConfirm('delhook', (id) => {
  const endpoint = peek.endpoint(id)
  if (!endpoint) return null
  const count = peek.deliveries().filter((d) => d.endpointId === id).length
  return {
    title: 'Delete this endpoint?',
    body: `${endpoint.url} stops receiving events. Pending retries are dropped and its ${fmt(count)} deliveries are removed from the history.`,
    confirmLabel: 'Delete endpoint',
    danger: true,
    onConfirm: async () => {
      await deleteEndpoint(id)
      closeLayer()
      toast('Endpoint deleted')
    },
  }
})

registerConfirm('replay', (id) => {
  const delivery = peek.delivery(id)
  const endpoint = delivery && peek.endpoint(delivery.endpointId)
  if (!delivery || !endpoint) return null
  const retry = delivery.status === 'wa'
  const stale = endpoint.broken && delivery.status !== 'ok'
  return {
    title: retry ? 'Retry this delivery now?' : 'Replay this delivery?',
    body: (
      <>
        The <Mono>{delivery.event}</Mono> event of {deliveryDate(delivery.at)} is sent again, right
        away, to <b className='font-medium'>{endpointName(endpoint)}</b>. The original attempt stays
        in the history.
      </>
    ),
    extra: !endpoint.enabled ? (
      <Callout tone='wa' icon='tri' className='mb-3'>
        This endpoint is disabled. Enable it first, or the replay is refused.
      </Callout>
    ) : stale ? (
      <Callout tone='wa' icon='tri' className='mb-3'>
        This endpoint answered {deliveryLabel(delivery)} before. If it is not fixed, the replay
        fails again.
      </Callout>
    ) : undefined,
    confirmLabel: retry ? 'Retry now' : delivery.replays ? 'Replay again' : 'Replay',
    onConfirm: async () => {
      const result = await replayDelivery(id)
      if (result === 'disabled') {
        toast('This endpoint is disabled. Enable it to replay.')
      } else if (result) {
        toast(
          `Replayed · ${deliveryLabel(result)}${
            result.status === 'er' ? '. Still failing: check the endpoint.' : ''
          }`
        )
      }
    },
  }
})

registerConfirm('replayhook', (id) => {
  const endpoint = peek.endpoint(id)
  if (!endpoint) return null
  const targets = replayTargets(
    withinRetention(peek.deliveries().filter((d) => d.endpointId === id))
  )
  return {
    title: `Replay ${targets.length} failed ${targets.length > 1 ? 'deliveries' : 'delivery'}?`,
    body: (
      <>
        They are sent again, oldest first, to{' '}
        <b className='font-medium'>{endpointName(endpoint)}</b>. The original attempts stay in the
        history.
      </>
    ),
    extra: endpoint.broken ? (
      <Callout tone='wa' icon='tri' className='mb-3'>
        This endpoint is still failing. Most replays will fail again until it is fixed.
      </Callout>
    ) : undefined,
    confirmLabel: `Replay ${targets.length}`,
    onConfirm: async () => {
      if (!endpoint.enabled) {
        toast('This endpoint is disabled. Enable it to replay.')
        return
      }
      const summary = await replayDeliveries(targets.map((d) => d.id).reverse())
      toast(summarizeReplays({ ...summary, skip: 0 }))
    },
  }
})

registerAction('enable', async (id) => {
  const user = peek.user(id)
  if (!user) return
  await setUserStatus(id, 'ok', 'Active')
  toast(`${user.name} enabled`)
})

registerAction('adddef', async (name) => {
  await addDefaultRole(name)
  toast(`${name} is now given to every new user`)
})

registerAction('rmdef', async (name) => {
  await removeDefaultRole(name)
  toast(`${name} is no longer a default role`)
})

registerAction('ssosetup', async (id) => {
  await requestSso(id)
  toast('Setup link created. Send it to their IT team.')
})

registerAction('testhook', async (id) => {
  const endpoint = peek.endpoint(id)
  if (!endpoint) return
  if (!endpoint.enabled) {
    toast('This endpoint is disabled. Enable it to send a test.')
    return
  }
  const sent = await sendTestEvent(id)
  if (sent) toast(`Test event sent · ${deliveryLabel(sent)}`)
})

registerAction('togglehook', async (id) => {
  const endpoint = peek.endpoint(id)
  if (!endpoint) return
  const enable = !endpoint.enabled
  await toggleEndpoint(id, enable)
  toast(enable ? 'Endpoint enabled' : 'Endpoint disabled')
})

registerAction('hookdel', (id) => {
  const route = currentRoute()
  if (!isSpaceRoute(route)) return
  closeLayer()
  go(
    withSearch(realmPath(route.orgId, route.deploymentId, route.realmId, 'webhooks/deliveries'), {
      endpoint: id,
    })
  )
})
